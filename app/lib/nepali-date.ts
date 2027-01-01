import NepaliDate from "nepali-date-converter";

export type CalendarSystemPreference = "ad" | "bs";

export const CALENDAR_SYSTEM_STORAGE_KEY = "slate.calendar.system";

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

export const BS_SHORT_MONTH_NAMES = [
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

/**
 * Shared AD ↔ BS date conversion primitives.
 *
 * All public functions in this module use 1-indexed months (1–12), whereas
 * `nepali-date-converter` expects 0-indexed months internally. Keeping this
 * wrapper as the single import point prevents off-by-one drift across features.
 */
export interface DateParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-32
}

// Cap cache size so long sessions browsing many years do not grow unboundedly.
const bsDateCache = new Map<string, DateParts>();

export function readSavedCalendarSystem(): CalendarSystemPreference {
  if (typeof window === "undefined") {
    return "ad";
  }

  try {
    return window.localStorage.getItem(CALENDAR_SYSTEM_STORAGE_KEY) === "bs" ? "bs" : "ad";
  } catch {
    return "ad";
  }
}

export function saveCalendarSystem(system: CalendarSystemPreference): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(CALENDAR_SYSTEM_STORAGE_KEY, system);
  } catch {
    // Ignore storage write errors.
  }
}

export function parseIsoParts(adIso: string): DateParts {
  const [year, month, day] = adIso.split("-").map(Number);
  return { year, month, day };
}

export function formatIsoParts(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function getLocalTodayIso(now: Date = new Date()): string {
  return formatIsoParts(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function toBsDate(adIso: string): DateParts {
  const cached = bsDateCache.get(adIso);
  if (cached) {
    return cached;
  }

  const { year, month, day } = parseIsoParts(adIso);
  // Construct a local calendar Date to avoid UTC offset shifting the day.
  const bs = new NepaliDate(new Date(year, month - 1, day)).getBS();
  const parts: DateParts = {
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

/**
 * Parses a BS date string ("YYYY-MM-DD") and returns the canonical AD ISO string,
 * or null when the format is invalid or the BS calendar date does not exist.
 */
export function parseBsDateToAdIso(raw: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim());
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 32) {
    return null;
  }

  try {
    const adIso = toAdIso(year, month, day);
    // Round-trip check catches invalid BS dates (e.g., day 32 on a 30-day month)
    // because `nepali-date-converter` silently overflows instead of throwing.
    const roundTrip = toBsDate(adIso);
    if (roundTrip.year !== year || roundTrip.month !== month || roundTrip.day !== day) {
      return null;
    }
    return adIso;
  } catch {
    return null;
  }
}

export function formatShortEntryDate(adIso: string, system: CalendarSystemPreference): string {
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
