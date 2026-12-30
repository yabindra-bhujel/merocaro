import {
  BS_MONTH_NAMES,
  BS_SHORT_MONTH_NAMES,
  getBsDaysInMonth,
  parseIsoParts,
  readSavedCalendarSystem,
  toAdIso,
  toBsDate,
  type DateParts,
} from "~/lib/nepali-date";

import type { TaskCalendarSystem } from "../types";

export { BS_MONTH_NAMES, getBsDaysInMonth, toAdIso, toBsDate };
export type BsDateParts = DateParts;

const AD_SHORT_DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

export function readCalendarSystem(): TaskCalendarSystem {
  return readSavedCalendarSystem();
}

export function getBsYearOptions(todayIso: string): number[] {
  const currentYear = toBsDate(todayIso).year;
  const minYear = Math.max(2000, currentYear - 1);
  const maxYear = Math.min(2090, currentYear + 5);
  const years: number[] = [];
  for (let year = minYear; year <= maxYear; year++) {
    years.push(year);
  }
  return years;
}

export function formatDueDateForSystem(
  dueDate: string,
  todayIso: string,
  system: TaskCalendarSystem,
): string {
  if (dueDate === todayIso) {
    return "Today";
  }

  if (system === "bs") {
    try {
      const bs = toBsDate(dueDate);
      const shortMonth =
        BS_SHORT_MONTH_NAMES[bs.month - 1] ?? BS_SHORT_MONTH_NAMES[0];
      return `${shortMonth} ${bs.day}`;
    } catch {
      // Fallback to AD formatting if outside supported BS converter range.
    }
  }

  const { year, month, day } = parseIsoParts(dueDate);
  return AD_SHORT_DATE_FORMATTER.format(new Date(year, month - 1, day));
}
