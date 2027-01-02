import { deriveDisplayStatus } from "~/features/billing/invoicing/domain/document-policy";
import type { BusinessDocument } from "~/features/billing/invoicing/types";
import { calculateDocumentTotals } from "~/features/billing/invoicing/utils/invoice-math";
import type { RentCharge, RentPayment, RentTenancy } from "~/features/billing/rent/types";
import {
  dueDayFromStartDate,
  formatRentPeriodLabel,
  remainingRentForPeriod,
  rentPeriodFromAdDate,
  toCalendarRentPeriod,
} from "~/features/billing/rent/utils/rent-summary";
import { resolveRecurringDateAdIso } from "~/features/finance/budget/recurring/utils/recurring-date";
import type { RecurringItem } from "~/features/finance/budget/recurring/types";
import { formatPeriodKey } from "~/features/finance/budget/utils/budget-date";
import { roundRupees, type CurrencyNumberFormat } from "~/lib/currency";
import {
  formatIsoParts,
  getBsDaysInMonth,
  parseIsoParts,
  toAdIso,
  toBsDate,
} from "~/lib/nepali-date";

import type {
  CalendarDayCashFlow,
  CalendarDayCell,
  CalendarEvent,
  CalendarLayerVisibility,
  CalendarMonthMoneySummary,
  CalendarOverlayItem,
  CalendarOverlayTone,
  CalendarSystem,
} from "../types";

export interface CalendarOverlaySources {
  recurringItems: readonly RecurringItem[];
  recurringAppliedByPeriod: Readonly<Record<string, ReadonlySet<string>>>;
  documents: readonly BusinessDocument[];
  rentTenancies: readonly RentTenancy[];
  rentPayments: readonly RentPayment[];
  rentCharges: readonly RentCharge[];
  personalEvents: readonly CalendarEvent[];
}

export interface CalendarOverlaysResult {
  itemsByDate: Readonly<Record<string, readonly CalendarOverlayItem[]>>;
  upcomingItems: readonly CalendarOverlayItem[];
  monthMoneyItems: readonly CalendarOverlayItem[];
  summary: CalendarMonthMoneySummary;
}

interface VisiblePeriod {
  year: number;
  month: number;
  periodStr: string;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const TONE_SORT_WEIGHT: Record<CalendarOverlayTone, number> = {
  rose: 0,
  amber: 1,
  violet: 2,
  sky: 3,
  emerald: 4,
  muted: 5,
};

function getDaysInAdMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function resolveDateInSystem(
  year: number,
  month: number,
  day: number,
  system: CalendarSystem,
): string | null {
  try {
    if (system === "bs") {
      const maxDay = getBsDaysInMonth(year, month);
      return toAdIso(year, month, Math.min(Math.max(1, day), maxDay));
    }
    const maxDay = getDaysInAdMonth(year, month);
    return formatIsoParts(year, month, Math.min(Math.max(1, day), maxDay));
  } catch {
    return null;
  }
}

export function collectVisiblePeriods(
  cells: readonly { date: string }[],
  system: CalendarSystem,
): VisiblePeriod[] {
  const seen = new Map<string, VisiblePeriod>();

  for (const cell of cells) {
    let year: number;
    let month: number;

    if (system === "bs") {
      try {
        const bs = toBsDate(cell.date);
        year = bs.year;
        month = bs.month;
      } catch {
        continue;
      }
    } else {
      const ad = parseIsoParts(cell.date);
      year = ad.year;
      month = ad.month;
    }

    const periodStr = `${year}-${String(month).padStart(2, "0")}`;
    if (!seen.has(periodStr)) {
      seen.set(periodStr, { year, month, periodStr });
    }
  }

  return [...seen.values()];
}

export function listVisibleRecurringPeriodKeys(
  cells: readonly CalendarDayCell[],
  system: CalendarSystem,
): string[] {
  return collectVisiblePeriods(cells, system).map((period) =>
    formatPeriodKey({ year: period.year, month: period.month }, system),
  );
}

function projectRecurringItems(
  items: readonly RecurringItem[],
  appliedByPeriod: Readonly<Record<string, ReadonlySet<string>>>,
  periods: readonly VisiblePeriod[],
  dateSet: ReadonlySet<string>,
  system: CalendarSystem,
): CalendarOverlayItem[] {
  const result: CalendarOverlayItem[] = [];

  for (const period of periods) {
    const periodKey = formatPeriodKey({ year: period.year, month: period.month }, system);
    const appliedIds = appliedByPeriod[periodKey];

    for (const item of items) {
      if (!item.active) {
        continue;
      }
      const date = resolveRecurringDateAdIso(
        item.dayOfMonth,
        { year: period.year, month: period.month },
        system,
      );
      if (!dateSet.has(date)) {
        continue;
      }

      const isApplied = appliedIds?.has(item.id) ?? false;
      const subtitle = item.note ? `${item.category} · ${item.note}` : item.category;
      result.push({
        id: `recurring:${item.id}:${periodKey}`,
        date,
        layer: "recurring",
        title: item.title,
        subtitle,
        amount: item.amount,
        flow: "out",
        statusLabel: isApplied ? "Logged" : "Due",
        tone: isApplied ? "muted" : "amber",
        href: "/budget/recurring",
      });
    }
  }

  return result;
}

function projectInvoices(
  documents: readonly BusinessDocument[],
  dateSet: ReadonlySet<string>,
  todayIso: string,
): CalendarOverlayItem[] {
  const result: CalendarOverlayItem[] = [];

  for (const doc of documents) {
    if (doc.type !== "invoice" || doc.status === "draft" || !ISO_DATE_RE.test(doc.dueDate)) {
      continue;
    }
    if (!dateSet.has(doc.dueDate)) {
      continue;
    }

    const displayStatus = deriveDisplayStatus(doc, todayIso);
    const total = calculateDocumentTotals(doc).grandTotal;
    const title = doc.to.name.trim() || doc.docNumber || "Invoice";
    const statusLabel =
      displayStatus === "overdue" ? "Overdue" : displayStatus === "paid" ? "Paid" : "Due";
    const tone: CalendarOverlayTone =
      displayStatus === "overdue" ? "rose" : displayStatus === "paid" ? "emerald" : "sky";

    result.push({
      id: `invoice:${doc.id}`,
      date: doc.dueDate,
      layer: "invoices",
      title,
      subtitle: doc.docNumber || "Invoice",
      amount: total,
      flow: "in",
      statusLabel,
      tone,
      href: `/invoices/${doc.id}`,
    });
  }

  return result;
}

function periodChargeExtras(
  charges: readonly RentCharge[],
  tenancyId: string,
  periodStr: string,
  system: CalendarSystem,
): number {
  let extras = 0;
  for (const charge of charges) {
    if (charge.tenancyId !== tenancyId) {
      continue;
    }
    if (toCalendarRentPeriod(charge.period, system) !== periodStr) {
      continue;
    }
    extras = roundRupees(extras + charge.electricity + charge.water + charge.other);
  }
  return extras;
}

function resolveRentDueDateForPeriod(
  tenancy: RentTenancy,
  period: VisiblePeriod,
  system: CalendarSystem,
): string | null {
  const startPeriod = rentPeriodFromAdDate(tenancy.startDate, system);
  if (!startPeriod || period.periodStr < startPeriod) {
    return null;
  }

  if (tenancy.status === "ended" && tenancy.endedOn) {
    const endPeriod = rentPeriodFromAdDate(tenancy.endedOn, system);
    if (endPeriod && period.periodStr > endPeriod) {
      return null;
    }
  }

  const dueDate =
    period.periodStr === startPeriod
      ? tenancy.startDate
      : resolveDateInSystem(
          period.year,
          period.month,
          system === "bs" ? dueDayFromStartDate(tenancy.startDate, "bs") : tenancy.dueDay,
          system,
        );

  if (!dueDate) {
    return null;
  }
  if (tenancy.status === "ended" && tenancy.endedOn && dueDate > tenancy.endedOn) {
    return null;
  }
  return dueDate;
}

function projectRentItems(
  tenancies: readonly RentTenancy[],
  payments: readonly RentPayment[],
  charges: readonly RentCharge[],
  periods: readonly VisiblePeriod[],
  dateSet: ReadonlySet<string>,
  system: CalendarSystem,
  todayIso: string,
): CalendarOverlayItem[] {
  const result: CalendarOverlayItem[] = [];

  for (const period of periods) {
    const periodLabel = formatRentPeriodLabel(period.periodStr, system);

    for (const tenancy of tenancies) {
      const dueDate = resolveRentDueDateForPeriod(tenancy, period, system);
      if (!dueDate || !dateSet.has(dueDate)) {
        continue;
      }

      const extras = periodChargeExtras(charges, tenancy.id, period.periodStr, system);
      const totalDue = roundRupees(tenancy.monthlyRent + extras);
      const remaining = remainingRentForPeriod(
        tenancy,
        payments,
        period.periodStr,
        undefined,
        system,
        charges,
      );

      const isPaid = remaining <= 0;
      const isPartial = !isPaid && remaining < totalDue;
      const isOverdue = !isPaid && !isPartial && dueDate < todayIso;

      const statusLabel = isPaid ? "Paid" : isPartial ? "Partial" : isOverdue ? "Overdue" : "Due";
      const tone: CalendarOverlayTone = isPaid
        ? "emerald"
        : isPartial
          ? "amber"
          : isOverdue
            ? "rose"
            : "violet";

      result.push({
        id: `rent:${tenancy.id}:${period.periodStr}`,
        date: dueDate,
        layer: "rent",
        title: tenancy.partyName,
        subtitle: isPartial ? `${periodLabel} · Balance left` : periodLabel,
        amount: isPaid ? totalDue : remaining,
        flow: "in",
        statusLabel,
        tone,
        href: "/rent",
      });
    }
  }

  return result;
}

function buildPersonalSubtitle(event: CalendarEvent, occurrenceYear: number): string {
  const parts: string[] = [];
  if (event.recurrence === "yearly" && occurrenceYear > event.year) {
    const years = occurrenceYear - event.year;
    if (event.kind === "birthday") {
      parts.push(`Turns ${years}`);
    } else if (event.kind === "anniversary") {
      parts.push(`${years} yr`);
    }
  }
  const sysTag = event.calendarSystem.toUpperCase();
  const recTag =
    event.recurrence === "yearly"
      ? `${sysTag} · Yearly`
      : event.recurrence === "monthly"
        ? `${sysTag} · Monthly`
        : sysTag;
  parts.push(recTag);
  if (event.note) {
    parts.push(event.note);
  }
  return parts.join(" · ");
}

function projectSinglePersonalEvent(
  event: CalendarEvent,
  periodsBySystem: Record<CalendarSystem, readonly VisiblePeriod[]>,
  dateSet: ReadonlySet<string>,
): CalendarOverlayItem[] {
  const items: CalendarOverlayItem[] = [];
  const systemPeriods = periodsBySystem[event.calendarSystem];

  if (event.recurrence === "none") {
    const date = resolveDateInSystem(event.year, event.month, event.day, event.calendarSystem);
    if (date && dateSet.has(date)) {
      items.push({
        id: `personal:${event.id}:${date}`,
        date,
        layer: "personal",
        title: event.title,
        subtitle: buildPersonalSubtitle(event, event.year),
        statusLabel:
          event.kind === "birthday"
            ? "Birthday"
            : event.kind === "anniversary"
              ? "Anniversary"
              : "Memo",
        tone: "emerald",
        personalEvent: event,
      });
    }
    return items;
  }

  if (event.recurrence === "yearly") {
    const years = new Set(systemPeriods.map((p) => p.year));
    for (const targetYear of years) {
      if (targetYear < event.year) {
        continue;
      }
      const date = resolveDateInSystem(targetYear, event.month, event.day, event.calendarSystem);
      if (!date || !dateSet.has(date)) {
        continue;
      }
      items.push({
        id: `personal:${event.id}:${date}`,
        date,
        layer: "personal",
        title: event.title,
        subtitle: buildPersonalSubtitle(event, targetYear),
        statusLabel:
          event.kind === "birthday"
            ? "Birthday"
            : event.kind === "anniversary"
              ? "Anniversary"
              : "Yearly",
        tone: "emerald",
        personalEvent: event,
      });
    }
    return items;
  }

  for (const period of systemPeriods) {
    if (period.year < event.year || (period.year === event.year && period.month < event.month)) {
      continue;
    }
    const date = resolveDateInSystem(period.year, period.month, event.day, event.calendarSystem);
    if (!date || !dateSet.has(date)) {
      continue;
    }
    items.push({
      id: `personal:${event.id}:${date}`,
      date,
      layer: "personal",
      title: event.title,
      subtitle: buildPersonalSubtitle(event, period.year),
      statusLabel:
        event.kind === "birthday"
          ? "Birthday"
          : event.kind === "anniversary"
            ? "Anniversary"
            : "Monthly",
      tone: "emerald",
      personalEvent: event,
    });
  }

  return items;
}

export function projectPersonalEventsForDates(
  events: readonly CalendarEvent[],
  dates: readonly string[],
): CalendarOverlayItem[] {
  if (events.length === 0 || dates.length === 0) {
    return [];
  }

  const dateSet = new Set(dates);
  const dateEntries = dates.map((date) => ({ date }));
  const periodsBySystem: Record<CalendarSystem, readonly VisiblePeriod[]> = {
    ad: collectVisiblePeriods(dateEntries, "ad"),
    bs: collectVisiblePeriods(dateEntries, "bs"),
  };

  const result: CalendarOverlayItem[] = [];
  for (const event of events) {
    result.push(...projectSinglePersonalEvent(event, periodsBySystem, dateSet));
  }
  return result;
}

function projectPersonalEvents(
  events: readonly CalendarEvent[],
  cells: readonly CalendarDayCell[],
  dateSet: ReadonlySet<string>,
): CalendarOverlayItem[] {
  if (events.length === 0) {
    return [];
  }

  const periodsBySystem: Record<CalendarSystem, readonly VisiblePeriod[]> = {
    ad: collectVisiblePeriods(cells, "ad"),
    bs: collectVisiblePeriods(cells, "bs"),
  };

  const result: CalendarOverlayItem[] = [];
  for (const event of events) {
    result.push(...projectSinglePersonalEvent(event, periodsBySystem, dateSet));
  }
  return result;
}

function sortDayItems(items: CalendarOverlayItem[]): CalendarOverlayItem[] {
  return items.sort((left, right) => {
    const toneDiff = TONE_SORT_WEIGHT[left.tone] - TONE_SORT_WEIGHT[right.tone];
    if (toneDiff !== 0) {
      return toneDiff;
    }
    return left.title.localeCompare(right.title);
  });
}

function isOpenMoneyItem(item: CalendarOverlayItem): boolean {
  return item.flow !== undefined && item.statusLabel !== "Paid" && item.statusLabel !== "Logged";
}

function compareByDateAndTone(left: CalendarOverlayItem, right: CalendarOverlayItem): number {
  if (left.date !== right.date) {
    return left.date.localeCompare(right.date);
  }
  const toneDiff = TONE_SORT_WEIGHT[left.tone] - TONE_SORT_WEIGHT[right.tone];
  if (toneDiff !== 0) {
    return toneDiff;
  }
  return left.title.localeCompare(right.title);
}

function collectMonthMoneyItems(
  items: readonly CalendarOverlayItem[],
  inCurrentMonthDates: ReadonlySet<string>,
): CalendarOverlayItem[] {
  return items
    .filter((item) => inCurrentMonthDates.has(item.date) && item.flow !== undefined)
    .sort(compareByDateAndTone);
}

function collectUpcomingItems(
  monthMoneyItems: readonly CalendarOverlayItem[],
): CalendarOverlayItem[] {
  return monthMoneyItems.filter(isOpenMoneyItem);
}

export function summarizeDayCashFlow(items: readonly CalendarOverlayItem[]): CalendarDayCashFlow {
  let inflow = 0;
  let outflow = 0;

  for (const item of items) {
    if (typeof item.amount !== "number" || item.amount <= 0 || !item.flow) {
      continue;
    }
    if (item.flow === "in") {
      inflow = roundRupees(inflow + item.amount);
    } else {
      outflow = roundRupees(outflow + item.amount);
    }
  }

  return {
    inflow,
    outflow,
    net: roundRupees(inflow - outflow),
  };
}

function formatCompactMagnitude(amount: number, format: CurrencyNumberFormat): string {
  const abs = Math.abs(amount);
  const trim = (value: number) => Number(value.toFixed(1)).toString();

  if (format === "nepal") {
    if (abs >= 10_000_000) {
      return `${trim(abs / 10_000_000)}Cr`;
    }
    if (abs >= 100_000) {
      return `${trim(abs / 100_000)}L`;
    }
  } else if (abs >= 1_000_000) {
    return `${trim(abs / 1_000_000)}M`;
  }

  if (abs >= 1_000) {
    return `${trim(abs / 1_000)}k`;
  }
  return String(Math.round(abs));
}

export function formatCompactCash(
  amount: number,
  flow: "in" | "out",
  format: CurrencyNumberFormat,
): string {
  const prefix = flow === "in" ? "+" : "-";
  return `${prefix}${formatCompactMagnitude(amount, format)}`;
}

function computeSummary(
  items: readonly CalendarOverlayItem[],
  inCurrentMonthDates: ReadonlySet<string>,
): CalendarMonthMoneySummary {
  let recurringTotal = 0;
  let recurringDueTotal = 0;
  let recurringCount = 0;
  let invoiceDueTotal = 0;
  let invoiceDueCount = 0;
  let invoiceOverdueCount = 0;
  let rentUnpaidTotal = 0;
  let rentDueCount = 0;
  let rentOverdueCount = 0;
  let totalInflow = 0;
  let totalOutflow = 0;
  let moneyItemCount = 0;
  let personalCount = 0;

  for (const item of items) {
    if (!inCurrentMonthDates.has(item.date)) {
      continue;
    }

    if (item.flow === "in") {
      moneyItemCount += 1;
      totalInflow = roundRupees(totalInflow + (item.amount ?? 0));
    } else if (item.flow === "out") {
      moneyItemCount += 1;
      totalOutflow = roundRupees(totalOutflow + (item.amount ?? 0));
    }

    if (item.layer === "recurring") {
      recurringCount += 1;
      recurringTotal = roundRupees(recurringTotal + (item.amount ?? 0));
      if (item.statusLabel !== "Logged") {
        recurringDueTotal = roundRupees(recurringDueTotal + (item.amount ?? 0));
      }
    } else if (item.layer === "invoices") {
      if (item.statusLabel !== "Paid") {
        invoiceDueCount += 1;
        invoiceDueTotal = roundRupees(invoiceDueTotal + (item.amount ?? 0));
      }
      if (item.statusLabel === "Overdue") {
        invoiceOverdueCount += 1;
      }
    } else if (item.layer === "rent") {
      if (item.statusLabel !== "Paid") {
        rentDueCount += 1;
        rentUnpaidTotal = roundRupees(rentUnpaidTotal + (item.amount ?? 0));
      }
      if (item.statusLabel === "Overdue") {
        rentOverdueCount += 1;
      }
    } else if (item.layer === "personal") {
      personalCount += 1;
    }
  }

  const expectedInTotal = roundRupees(invoiceDueTotal + rentUnpaidTotal);
  const expectedOutTotal = recurringDueTotal;

  return {
    recurringTotal,
    recurringDueTotal,
    recurringCount,
    invoiceDueTotal,
    invoiceDueCount,
    invoiceOverdueCount,
    rentUnpaidTotal,
    rentDueCount,
    rentOverdueCount,
    expectedInTotal,
    expectedOutTotal,
    netCashFlow: roundRupees(expectedInTotal - expectedOutTotal),
    totalInflow,
    totalOutflow,
    totalNetCashFlow: roundRupees(totalInflow - totalOutflow),
    moneyItemCount,
    overdueCount: invoiceOverdueCount + rentOverdueCount,
    personalCount,
  };
}

export function buildCalendarOverlays(input: {
  cells: readonly CalendarDayCell[];
  calendarSystem: CalendarSystem;
  todayIso: string;
  layers: CalendarLayerVisibility;
  sources: CalendarOverlaySources;
}): CalendarOverlaysResult {
  const { cells, calendarSystem, todayIso, layers, sources } = input;
  const dateSet = new Set(cells.map((cell) => cell.date));
  const inCurrentMonthDates = new Set(
    cells.filter((cell) => cell.inCurrentMonth).map((cell) => cell.date),
  );
  const visiblePeriods = collectVisiblePeriods(cells, calendarSystem);

  const allItems: CalendarOverlayItem[] = [];

  if (layers.recurring) {
    allItems.push(
      ...projectRecurringItems(
        sources.recurringItems,
        sources.recurringAppliedByPeriod,
        visiblePeriods,
        dateSet,
        calendarSystem,
      ),
    );
  }

  if (layers.invoices) {
    allItems.push(...projectInvoices(sources.documents, dateSet, todayIso));
  }

  if (layers.rent) {
    allItems.push(
      ...projectRentItems(
        sources.rentTenancies,
        sources.rentPayments,
        sources.rentCharges,
        visiblePeriods,
        dateSet,
        calendarSystem,
        todayIso,
      ),
    );
  }

  if (layers.personal) {
    allItems.push(...projectPersonalEvents(sources.personalEvents, cells, dateSet));
  }

  const grouped: Record<string, CalendarOverlayItem[]> = {};
  for (const item of allItems) {
    const bucket = grouped[item.date];
    if (bucket) {
      bucket.push(item);
    } else {
      grouped[item.date] = [item];
    }
  }

  for (const key of Object.keys(grouped)) {
    sortDayItems(grouped[key]);
  }

  const monthMoneyItems = collectMonthMoneyItems(allItems, inCurrentMonthDates);

  return {
    itemsByDate: grouped,
    upcomingItems: collectUpcomingItems(monthMoneyItems),
    monthMoneyItems,
    summary: computeSummary(allItems, inCurrentMonthDates),
  };
}
