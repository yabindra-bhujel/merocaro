import NepaliDate from "nepali-date-converter";

import type { TaskCalendarSystem } from "../types";

const CALENDAR_SYSTEM_STORAGE_KEY = "slate.calendar.system";

export const BS_MONTH_NAMES = [
  "Baisakh",
  "Jestha",
  "Asar",
  "Shrawan",
  "Bhadra",
  "Aswin",
  "Kartik",
  "Mangsir",
  "Poush",
  "Magh",
  "Falgun",
  "Chaitra",
] as const;

const BS_SHORT_MONTH_NAMES = [
  "Bai",
  "Jes",
  "Asa",
  "Shr",
  "Bha",
  "Asw",
  "Kar",
  "Man",
  "Pou",
  "Mag",
  "Fal",
  "Cha",
] as const;

const AD_SHORT_DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

export interface BsDateParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-32
}

export function readCalendarSystem(): TaskCalendarSystem {
  if (typeof window === "undefined") {
    return "ad";
  }

  try {
    return window.localStorage.getItem(CALENDAR_SYSTEM_STORAGE_KEY) === "bs"
      ? "bs"
      : "ad";
  } catch {
    return "ad";
  }
}

function parseIsoParts(adIso: string): { year: number; month: number; day: number } {
  const [year, month, day] = adIso.split("-").map(Number);
  return { year, month, day };
}

function formatIsoParts(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

const bsDateCache = new Map<string, BsDateParts>();

export function toBsDate(adIso: string): BsDateParts {
  const cached = bsDateCache.get(adIso);
  if (cached) {
    return cached;
  }

  const { year, month, day } = parseIsoParts(adIso);
  const bs = new NepaliDate(new Date(year, month - 1, day)).getBS();
  const parts: BsDateParts = {
    year: bs.year,
    month: bs.month + 1,
    day: bs.date,
  };

  if (bsDateCache.size > 512) {
    bsDateCache.clear();
  }
  bsDateCache.set(adIso, parts);
  return parts;
}

export function toAdIso(bsYear: number, bsMonth: number, bsDay: number): string {
  const date = new NepaliDate(bsYear, bsMonth - 1, bsDay).toJsDate();
  return formatIsoParts(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

export function getBsDaysInMonth(bsYear: number, bsMonth: number): number {
  const start = new NepaliDate(bsYear, bsMonth - 1, 1).toJsDate();
  const nextYear = bsMonth === 12 ? bsYear + 1 : bsYear;
  const nextMonth = bsMonth === 12 ? 1 : bsMonth + 1;
  const nextStart = new NepaliDate(nextYear, nextMonth - 1, 1).toJsDate();
  return Math.round((nextStart.getTime() - start.getTime()) / 86_400_000);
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
      const shortMonth = BS_SHORT_MONTH_NAMES[bs.month - 1] ?? BS_SHORT_MONTH_NAMES[0];
      return `${shortMonth} ${bs.day}`;
    } catch {
      // Fallback to AD formatting if outside supported BS converter range.
    }
  }

  const { year, month, day } = parseIsoParts(dueDate);
  return AD_SHORT_DATE_FORMATTER.format(new Date(year, month - 1, day));
}
