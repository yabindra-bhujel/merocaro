import { deriveDisplayStatus } from "~/features/billing/invoicing/domain/document-policy";
import type { BusinessDocument } from "~/features/billing/invoicing/types";
import { calculateDocumentTotals } from "~/features/billing/invoicing/utils/invoice-math";
import type { RentCharge, RentPayment, RentTenancy } from "~/features/billing/rent/types";
import {
  calculateRentBalances,
  calculateRentTotals,
  dueDateForPeriod,
  dueDayFromStartDate,
  nextRentPeriod,
  remainingRentForPeriod,
  rentPeriodFromAdDate,
} from "~/features/billing/rent/utils/rent-summary";
import type { CalendarEvent } from "~/features/date-tools/calendar/types";
import { projectPersonalEventsForDates } from "~/features/date-tools/calendar/utils/calendar-overlays";
import type { Asset } from "~/features/finance/assets/types";
import {
  calculateAssetTotals,
  combineAssetNetWorth,
} from "~/features/finance/assets/utils/asset-summary";
import type { HisabEntry } from "~/features/finance/budget/hisab/types";
import { calculateHisabTotals } from "~/features/finance/budget/hisab/utils/hisab-summary";
import type { RecurringItem } from "~/features/finance/budget/recurring/types";
import { resolveRecurringDateAdIso } from "~/features/finance/budget/recurring/utils/recurring-date";
import type { BudgetCalendarSystem, BudgetEntry } from "~/features/finance/budget/types";
import {
  formatPeriodKey,
  formatPeriodLabel,
  getPeriodForDate,
  isDateInPeriod,
  shiftPeriod,
} from "~/features/finance/budget/utils/budget-date";
import { calculateSummary } from "~/features/finance/budget/utils/budget-format";
import { roundRupees } from "~/lib/currency";
import { BS_MONTH_NAMES, formatIsoParts, parseIsoParts, toBsDate } from "~/lib/nepali-date";

import type { HomeSnapshot, HomeUpcomingItem } from "../types";

const UPCOMING_WINDOW_DAYS = 7;

const AD_TODAY_FORMATTER = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "short",
  day: "numeric",
  year: "numeric",
});

export interface HomeSnapshotInput {
  todayIso: string;
  calendarSystem: BudgetCalendarSystem;
  documents: readonly BusinessDocument[];
  budgetEntries: readonly BudgetEntry[];
  budgetLimits: Readonly<Record<string, number>>;
  hisabEntries: readonly HisabEntry[];
  assets?: readonly Asset[];
  rentTenancies?: readonly RentTenancy[];
  rentPayments?: readonly RentPayment[];
  rentCharges?: readonly RentCharge[];
  recurringItems?: readonly RecurringItem[];
  appliedRecurringIds?: readonly string[];
  nextAppliedRecurringIds?: readonly string[];
  personalEvents?: readonly CalendarEvent[];
}

export function formatTodayAdLabel(todayIso: string): string {
  const { year, month, day } = parseIsoParts(todayIso);
  return AD_TODAY_FORMATTER.format(new Date(year, month - 1, day));
}

export function formatTodayBsLabel(todayIso: string): string {
  const bs = toBsDate(todayIso);
  const monthName = BS_MONTH_NAMES[bs.month - 1] ?? String(bs.month);
  return `${monthName} ${bs.day}, ${bs.year}`;
}

function addDaysIso(iso: string, days: number): string {
  const { year, month, day } = parseIsoParts(iso);
  const target = new Date(year, month - 1, day + days);
  return formatIsoParts(target.getFullYear(), target.getMonth() + 1, target.getDate());
}

function isWithinWindow(dateIso: string, startIso: string, endIso: string): boolean {
  return Boolean(dateIso) && dateIso >= startIso && dateIso <= endIso;
}

function collectUpcomingInvoices(
  documents: readonly BusinessDocument[],
  startIso: string,
  endIso: string,
): HomeUpcomingItem[] {
  const items: HomeUpcomingItem[] = [];

  for (const doc of documents) {
    if (doc.type !== "invoice" || doc.status === "paid") {
      continue;
    }
    if (!isWithinWindow(doc.dueDate, startIso, endIso)) {
      continue;
    }
    const clientName = doc.to.name.trim();
    items.push({
      id: `invoice-${doc.id}`,
      date: doc.dueDate,
      title: clientName ? `${doc.docNumber} · ${clientName}` : doc.docNumber,
      kind: "receive",
      source: "invoice",
      amount: roundRupees(calculateDocumentTotals(doc).grandTotal),
      to: `/invoices/${doc.id}`,
    });
  }

  return items;
}

function collectUpcomingRecurring(
  input: HomeSnapshotInput,
  startIso: string,
  endIso: string,
): HomeUpcomingItem[] {
  const items: HomeUpcomingItem[] = [];
  const currentPeriod = getPeriodForDate(startIso, input.calendarSystem);
  const nextPeriod = shiftPeriod(currentPeriod, 1);
  const candidates = [
    { period: currentPeriod, applied: new Set(input.appliedRecurringIds ?? []) },
    { period: nextPeriod, applied: new Set(input.nextAppliedRecurringIds ?? []) },
  ];

  for (const item of input.recurringItems ?? []) {
    if (!item.active) {
      continue;
    }
    for (const candidate of candidates) {
      if (candidate.applied.has(item.id)) {
        continue;
      }
      const dueDate = resolveRecurringDateAdIso(
        item.dayOfMonth,
        candidate.period,
        input.calendarSystem,
      );
      if (!isWithinWindow(dueDate, startIso, endIso)) {
        continue;
      }
      items.push({
        id: `recurring-${item.id}-${formatPeriodKey(candidate.period, input.calendarSystem)}`,
        date: dueDate,
        title: item.title,
        kind: "pay",
        source: "recurring",
        amount: roundRupees(item.amount),
        to: "/budget/recurring",
      });
    }
  }

  return items;
}

function collectUpcomingRent(
  input: HomeSnapshotInput,
  startIso: string,
  endIso: string,
): HomeUpcomingItem[] {
  const items: HomeUpcomingItem[] = [];
  const rentPayments = input.rentPayments ?? [];
  const rentCharges = input.rentCharges ?? [];
  const currentRentPeriod = rentPeriodFromAdDate(startIso, input.calendarSystem);
  const rentPeriods = [currentRentPeriod, nextRentPeriod(currentRentPeriod)];

  for (const tenancy of input.rentTenancies ?? []) {
    if (tenancy.status !== "active") {
      continue;
    }
    const dueDay =
      input.calendarSystem === "bs" ? dueDayFromStartDate(tenancy.startDate, "bs") : tenancy.dueDay;
    for (const rentPeriod of rentPeriods) {
      const dueDate = dueDateForPeriod(rentPeriod, dueDay, input.calendarSystem);
      if (dueDate < tenancy.startDate || !isWithinWindow(dueDate, startIso, endIso)) {
        continue;
      }
      const remaining = remainingRentForPeriod(
        tenancy,
        rentPayments,
        rentPeriod,
        undefined,
        input.calendarSystem,
        rentCharges,
      );
      if (remaining <= 0) {
        continue;
      }
      items.push({
        id: `rent-${tenancy.id}-${rentPeriod}`,
        date: dueDate,
        title: `${tenancy.partyName} rent`,
        kind: "receive",
        source: "rent",
        amount: roundRupees(remaining),
        to: "/rent",
      });
    }
  }

  return items;
}

function buildWindowDates(startIso: string, windowDays: number): string[] {
  const dates: string[] = [];
  for (let offset = 0; offset <= windowDays; offset += 1) {
    dates.push(addDaysIso(startIso, offset));
  }
  return dates;
}

function collectUpcomingPersonalEvents(
  events: readonly CalendarEvent[],
  startIso: string,
): HomeUpcomingItem[] {
  if (events.length === 0) {
    return [];
  }

  const windowDates = buildWindowDates(startIso, UPCOMING_WINDOW_DAYS);
  const projected = projectPersonalEventsForDates(events, windowDates);

  return projected.map((item) => ({
    id: item.id,
    date: item.date,
    title: item.title,
    kind: "event",
    source: "calendar",
    detail: item.subtitle,
    badge: item.statusLabel ?? "Event",
    to: "/calendar",
  }));
}

function collectUpcomingItems(input: HomeSnapshotInput): HomeUpcomingItem[] {
  const startIso = input.todayIso;
  const endIso = addDaysIso(startIso, UPCOMING_WINDOW_DAYS);

  return [
    ...collectUpcomingInvoices(input.documents, startIso, endIso),
    ...collectUpcomingRecurring(input, startIso, endIso),
    ...collectUpcomingRent(input, startIso, endIso),
    ...collectUpcomingPersonalEvents(input.personalEvents ?? [], startIso),
  ].sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      (b.amount ?? -1) - (a.amount ?? -1) ||
      a.title.localeCompare(b.title),
  );
}

export function buildHomeSnapshot(input: HomeSnapshotInput): HomeSnapshot {
  const period = getPeriodForDate(input.todayIso, input.calendarSystem);
  const periodKey = formatPeriodKey(period, input.calendarSystem);
  const periodEntries = input.budgetEntries.filter((entry) =>
    isDateInPeriod(entry.date, period, input.calendarSystem),
  );
  const budgetSummary = calculateSummary(periodEntries, input.budgetLimits[periodKey] ?? null);
  const hisab = calculateHisabTotals(input.hisabEntries);
  const assetTotals = calculateAssetTotals(input.assets ?? []);
  const netWorth = combineAssetNetWorth(
    assetTotals.totalAssets,
    hisab.toReceive,
    assetTotals.totalLiabilities,
    hisab.toPay,
  );
  const rentBalances = calculateRentBalances(
    input.rentTenancies ?? [],
    input.rentPayments ?? [],
    input.todayIso,
    input.calendarSystem,
    input.rentCharges ?? [],
  );
  const rentTotals = calculateRentTotals(rentBalances);
  const upcomingItems = collectUpcomingItems(input);

  let unpaidCount = 0;
  let overdueCount = 0;
  let outstanding = 0;

  for (const doc of input.documents) {
    if (doc.type !== "invoice" || doc.status === "paid") {
      continue;
    }

    unpaidCount += 1;
    outstanding += calculateDocumentTotals(doc).grandTotal;
    if (deriveDisplayStatus(doc, input.todayIso) === "overdue") {
      overdueCount += 1;
    }
  }

  let totalToPay = 0;
  let totalToReceive = 0;
  for (const item of upcomingItems) {
    if (item.kind === "pay") {
      totalToPay += item.amount ?? 0;
    } else if (item.kind === "receive") {
      totalToReceive += item.amount ?? 0;
    }
  }

  return {
    todayAd: formatTodayAdLabel(input.todayIso),
    todayBs: formatTodayBsLabel(input.todayIso),
    invoices: {
      unpaidCount,
      overdueCount,
      outstanding: roundRupees(outstanding),
    },
    budget: {
      periodLabel: formatPeriodLabel(period, input.calendarSystem),
      spent: budgetSummary.spent,
      remaining: budgetSummary.remaining,
      budgetLimit: budgetSummary.budgetLimit,
      entryCount: periodEntries.length,
    },
    hisab: {
      openCount: hisab.openCount,
      toReceive: hisab.toReceive,
      toPay: hisab.toPay,
      net: hisab.net,
    },
    assets: {
      netWorth,
      totalAssets: roundRupees(assetTotals.totalAssets + hisab.toReceive),
      totalLiabilities: roundRupees(assetTotals.totalLiabilities + hisab.toPay),
      assetCount: assetTotals.assetCount,
      liabilityCount: assetTotals.liabilityCount,
    },
    rent: rentTotals,
    upcoming: {
      items: upcomingItems,
      totalToPay: roundRupees(totalToPay),
      totalToReceive: roundRupees(totalToReceive),
    },
  };
}
