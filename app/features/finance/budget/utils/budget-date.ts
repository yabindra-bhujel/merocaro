import {
  BS_MONTH_NAMES,
  CALENDAR_SYSTEM_STORAGE_KEY,
  formatIsoParts,
  getLocalTodayIso,
  parseBsDateToAdIso,
  parseIsoParts,
  readSavedCalendarSystem,
  toAdIso,
  toBsDate,
  type DateParts,
} from "~/lib/nepali-date";

import type { BudgetCalendarSystem, BudgetPeriod } from "../types";

export {
  CALENDAR_SYSTEM_STORAGE_KEY,
  getLocalTodayIso,
  parseBsDateToAdIso,
  toAdIso,
  toBsDate,
};
export type BsDateParts = DateParts;

const AD_MONTH_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
});

export function readBudgetCalendarSystem(): BudgetCalendarSystem {
  return readSavedCalendarSystem();
}

export function getPeriodForDate(
  adIso: string,
  system: BudgetCalendarSystem,
): BudgetPeriod {
  if (system === "bs") {
    const bs = toBsDate(adIso);
    return { year: bs.year, month: bs.month };
  }

  const { year, month } = parseIsoParts(adIso);
  return { year, month };
}

/**
 * Builds a storage key scoped by calendar system so AD and BS budgets for the
 * same numeric month never collide in SQLite.
 */
export function formatPeriodKey(
  period: BudgetPeriod,
  system: BudgetCalendarSystem,
): string {
  return `${system}-${period.year}-${String(period.month).padStart(2, "0")}`;
}

export function formatPeriodLabel(
  period: BudgetPeriod,
  system: BudgetCalendarSystem,
): string {
  if (system === "bs") {
    const name = BS_MONTH_NAMES[period.month - 1] ?? BS_MONTH_NAMES[0];
    return `${name} ${period.year}`;
  }

  return AD_MONTH_FORMATTER.format(new Date(period.year, period.month - 1, 1));
}

export function shiftPeriod(period: BudgetPeriod, delta: number): BudgetPeriod {
  const totalMonths = period.year * 12 + (period.month - 1) + delta;
  const year = Math.floor(totalMonths / 12);
  // Double-modulo keeps the month in 1–12 even when stepping backward across year boundaries.
  const month = (((totalMonths % 12) + 12) % 12) + 1;
  return { year, month };
}

export function isDateInPeriod(
  adIso: string,
  period: BudgetPeriod,
  system: BudgetCalendarSystem,
): boolean {
  const entryPeriod = getPeriodForDate(adIso, system);
  return entryPeriod.year === period.year && entryPeriod.month === period.month;
}

export function getDefaultDateForPeriod(
  period: BudgetPeriod,
  system: BudgetCalendarSystem,
  todayIso: string,
): string {
  if (isDateInPeriod(todayIso, period, system)) {
    return todayIso;
  }

  if (system === "bs") {
    return toAdIso(period.year, period.month, 1);
  }

  return formatIsoParts(period.year, period.month, 1);
}

export function formatShortEntryDate(
  adIso: string,
  system: BudgetCalendarSystem,
): string {
  if (system === "bs") {
    try {
      const bs = toBsDate(adIso);
      return formatIsoParts(bs.year, bs.month, bs.day);
    } catch {
      // Fallback to AD ISO outside supported BS range.
    }
  }

  return adIso;
}
