import type { HisabEntry } from "~/features/finance/budget/hisab/types";
import { calculateHisabTotals } from "~/features/finance/budget/hisab/utils/hisab-summary";
import type { BudgetCalendarSystem, BudgetEntry } from "~/features/finance/budget/types";
import {
  formatPeriodKey,
  formatPeriodLabel,
  getPeriodForDate,
  isDateInPeriod,
} from "~/features/finance/budget/utils/budget-date";
import { calculateSummary } from "~/features/finance/budget/utils/budget-format";
import { roundRupees } from "~/lib/currency";
import { deriveDisplayStatus } from "~/features/billing/invoicing/domain/document-policy";
import type { BusinessDocument } from "~/features/billing/invoicing/types";
import { calculateDocumentTotals } from "~/features/billing/invoicing/utils/invoice-math";
import { BS_MONTH_NAMES, parseIsoParts, toBsDate } from "~/lib/nepali-date";

import type { HomeSnapshot } from "../types";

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

export function buildHomeSnapshot(input: HomeSnapshotInput): HomeSnapshot {
  const period = getPeriodForDate(input.todayIso, input.calendarSystem);
  const periodKey = formatPeriodKey(period, input.calendarSystem);
  const periodEntries = input.budgetEntries.filter((entry) =>
    isDateInPeriod(entry.date, period, input.calendarSystem),
  );
  const budgetSummary = calculateSummary(periodEntries, input.budgetLimits[periodKey] ?? null);
  const hisab = calculateHisabTotals(input.hisabEntries);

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
  };
}
