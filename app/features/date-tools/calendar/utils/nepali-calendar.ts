import {
  BS_MONTH_NAMES,
  BS_SHORT_MONTH_NAMES,
  getBsDaysInMonth,
  toAdIso,
  toBsDate,
} from "~/lib/nepali-date";

import { getNepalHolidayByBsDate } from "../data/nepal-holidays";

export { BS_MONTH_NAMES, BS_SHORT_MONTH_NAMES, getBsDaysInMonth, toAdIso, toBsDate };
import type { CalendarDayCell, CalendarMonth, CalendarSystem, CalendarViewMode } from "../types";
import {
  buildMonthGrid,
  buildWeekGrid,
  formatCompactAdDate,
  formatDayHeading,
  formatIsoDate,
  formatMonthName,
  formatViewHeading,
  getMonthFromDate,
  getWeekStartIso,
  parseIsoDate,
  shiftAnchorDate,
  shiftIsoDateByDays,
  shiftMonth,
} from "./date-grid";

export const NEPAL_TIME_ZONE = "Asia/Kathmandu";

const LONG_WEEKDAY_FORMATTER = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
});

const SHORT_AD_MONTH_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
});

const SHORT_AD_MONTH_YEAR_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
});

export const BS_NEPALI_MONTH_NAMES = [
  "वैशाख",
  "जेठ",
  "असार",
  "साउन",
  "भदौ",
  "असोज",
  "कात्तिक",
  "मंसिर",
  "पुष",
  "माघ",
  "फागुन",
  "चैत",
] as const;

export const NEPALI_WEEKDAYS = [
  "आइतबार",
  "सोमबार",
  "मंगलबार",
  "बुधबार",
  "बिहीबार",
  "शुक्रबार",
  "शनिबार",
] as const;

const DEVANAGARI_DIGITS = ["०", "१", "२", "३", "४", "५", "६", "७", "८", "९"] as const;

export function toDevanagariDigits(value: number | string): string {
  return String(value).replace(/\d/g, (digit) => DEVANAGARI_DIGITS[Number(digit)] ?? digit);
}

function toLocalJsDate(adIso: string): Date {
  const { year, month, day } = parseIsoDate(adIso);
  return new Date(year, month - 1, day);
}

export function getNowInTimeZone(
  timeZone?: string,
  now: Date = new Date(),
): { date: string; minutesOfDay: number } {
  if (!timeZone) {
    return {
      date: formatIsoDate(now.getFullYear(), now.getMonth() + 1, now.getDate()),
      minutesOfDay: now.getHours() * 60 + now.getMinutes(),
    };
  }

  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

  const parts = formatter.formatToParts(now);
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value ?? 0);

  return {
    date: formatIsoDate(read("year"), read("month"), read("day")),
    minutesOfDay: (read("hour") % 24) * 60 + read("minute"),
  };
}

export function getTodayIsoForSystem(system: CalendarSystem, now: Date = new Date()): string {
  return getNowInTimeZone(system === "bs" ? NEPAL_TIME_ZONE : undefined, now).date;
}

export function getCurrentMinutesForSystem(system: CalendarSystem, now: Date = new Date()): number {
  return getNowInTimeZone(system === "bs" ? NEPAL_TIME_ZONE : undefined, now).minutesOfDay;
}

export function formatBsMonthName(month: number): string {
  return BS_MONTH_NAMES[month - 1] ?? BS_MONTH_NAMES[0];
}

export function formatBsMonthLabel({ year, month }: CalendarMonth): string {
  return `${formatBsMonthName(month)} ${year}`;
}

export function getFiscalYearStartYear(bsYear: number, bsMonth: number): number {
  // Nepali fiscal years run from Shrawan (month 4) through Asar (month 3 of next year).
  return bsMonth >= 4 ? bsYear : bsYear - 1;
}

export function formatFiscalYearLabel(startBsYear: number): string {
  const endShort = String((startBsYear + 1) % 100).padStart(2, "0");
  return `FY ${startBsYear}/${endShort}`;
}

export function formatBsDayHeading(adIso: string): string {
  const bs = toBsDate(adIso);
  const weekday = LONG_WEEKDAY_FORMATTER.format(toLocalJsDate(adIso));
  return `${weekday}, ${formatBsMonthName(bs.month)} ${bs.day}, ${bs.year}`;
}

export function formatCompactBsDate(adIso: string): string {
  const bs = toBsDate(adIso);
  return `${formatBsMonthName(bs.month)} ${bs.day}, ${bs.year}`;
}

export function formatCompactBsDateNepali(adIso: string): string {
  const bs = toBsDate(adIso);
  const monthName = BS_NEPALI_MONTH_NAMES[bs.month - 1] ?? BS_NEPALI_MONTH_NAMES[0];
  return `${monthName} ${toDevanagariDigits(bs.day)}, ${toDevanagariDigits(bs.year)}`;
}

export function formatNepaliWeekday(adIso: string): string {
  const weekdayIndex = toLocalJsDate(adIso).getDay();
  return NEPALI_WEEKDAYS[weekdayIndex] ?? NEPALI_WEEKDAYS[0];
}

function formatAdHint(adIso: string): string {
  const { day } = parseIsoDate(adIso);
  if (day === 1) {
    const shortMonth = SHORT_AD_MONTH_FORMATTER.format(toLocalJsDate(adIso));
    return `${shortMonth} 1`;
  }
  return String(day);
}

function formatBsHint(adIso: string): string {
  const bs = toBsDate(adIso);
  if (bs.day === 1) {
    const shortMonth = BS_SHORT_MONTH_NAMES[bs.month - 1] ?? BS_SHORT_MONTH_NAMES[0];
    return `${shortMonth} 1`;
  }
  return String(bs.day);
}

export function getNepalHoliday(adIso: string): string | null {
  try {
    const bs = toBsDate(adIso);
    return getNepalHolidayByBsDate(bs.year, bs.month, bs.day);
  } catch {
    return null;
  }
}

export function formatCounterpartRangeLabel(
  anchorDate: string,
  view: CalendarViewMode,
  system: CalendarSystem,
): string | null {
  try {
    if (view === "week") {
      const start = getWeekStartIso(anchorDate);
      const end = shiftIsoDateByDays(start, 6);
      if (system === "bs") {
        return `${formatCompactAdDate(start)} – ${formatCompactAdDate(end)}`;
      }
      const startBs = toBsDate(start);
      const endBs = toBsDate(end);
      if (startBs.year === endBs.year && startBs.month === endBs.month) {
        return `${formatBsMonthName(startBs.month)} ${startBs.day}–${endBs.day}, ${startBs.year}`;
      }
      return `${formatBsMonthName(startBs.month)} ${startBs.day}, ${startBs.year} – ${formatBsMonthName(endBs.month)} ${endBs.day}, ${endBs.year}`;
    }

    if (view === "year") {
      if (system === "bs") {
        const bsYear = toBsDate(anchorDate).year;
        const startAd = parseIsoDate(toAdIso(bsYear, 1, 1)).year;
        const endAd = parseIsoDate(toAdIso(bsYear, 12, getBsDaysInMonth(bsYear, 12))).year;
        return startAd === endAd ? `${startAd} AD` : `${startAd}–${endAd} AD`;
      }
      const adYear = parseIsoDate(anchorDate).year;
      const startBs = toBsDate(formatIsoDate(adYear, 1, 1)).year;
      const endBs = toBsDate(formatIsoDate(adYear, 12, 31)).year;
      return startBs === endBs ? `${startBs} BS` : `${startBs}–${endBs} BS`;
    }

    if (system === "bs") {
      const bs = toBsDate(anchorDate);
      const startIso = toAdIso(bs.year, bs.month, 1);
      const endIso = toAdIso(bs.year, bs.month, getBsDaysInMonth(bs.year, bs.month));
      const startParts = parseIsoDate(startIso);
      const endParts = parseIsoDate(endIso);
      if (startParts.year === endParts.year && startParts.month === endParts.month) {
        return SHORT_AD_MONTH_YEAR_FORMATTER.format(toLocalJsDate(startIso));
      }
      if (startParts.year === endParts.year) {
        return `${SHORT_AD_MONTH_FORMATTER.format(toLocalJsDate(startIso))} – ${SHORT_AD_MONTH_YEAR_FORMATTER.format(toLocalJsDate(endIso))}`;
      }
      return `${SHORT_AD_MONTH_YEAR_FORMATTER.format(toLocalJsDate(startIso))} – ${SHORT_AD_MONTH_YEAR_FORMATTER.format(toLocalJsDate(endIso))}`;
    }

    const ad = getMonthFromDate(anchorDate);
    const startBs = toBsDate(formatIsoDate(ad.year, ad.month, 1));
    const lastDay = new Date(ad.year, ad.month, 0).getDate();
    const endBs = toBsDate(formatIsoDate(ad.year, ad.month, lastDay));
    if (startBs.year === endBs.year && startBs.month === endBs.month) {
      return `${formatBsMonthName(startBs.month)} ${startBs.year}`;
    }
    if (startBs.year === endBs.year) {
      return `${formatBsMonthName(startBs.month)} – ${formatBsMonthName(endBs.month)} ${endBs.year}`;
    }
    return `${formatBsMonthName(startBs.month)} ${startBs.year} – ${formatBsMonthName(endBs.month)} ${endBs.year}`;
  } catch {
    return null;
  }
}

export function buildBsMonthGrid(
  { year, month }: CalendarMonth,
  todayIso: string,
): CalendarDayCell[] {
  const firstDayAdIso = toAdIso(year, month, 1);
  const firstWeekday = toLocalJsDate(firstDayAdIso).getDay();
  const daysInCurrent = getBsDaysInMonth(year, month);
  const prevMonth = shiftMonth({ year, month }, -1);
  const nextMonth = shiftMonth({ year, month }, 1);
  const daysInPrev = getBsDaysInMonth(prevMonth.year, prevMonth.month);

  const cells: CalendarDayCell[] = [];

  for (let i = firstWeekday - 1; i >= 0; i--) {
    const day = daysInPrev - i;
    const date = toAdIso(prevMonth.year, prevMonth.month, day);
    const holiday = getNepalHolidayByBsDate(prevMonth.year, prevMonth.month, day);
    cells.push({
      date,
      day,
      weekday: cells.length % 7,
      secondaryLabel: formatAdHint(date),
      ...(holiday ? { holiday } : {}),
      inCurrentMonth: false,
      isToday: date === todayIso,
    });
  }

  for (let day = 1; day <= daysInCurrent; day++) {
    const date = toAdIso(year, month, day);
    const holiday = getNepalHolidayByBsDate(year, month, day);
    cells.push({
      date,
      day,
      weekday: cells.length % 7,
      secondaryLabel: formatAdHint(date),
      ...(holiday ? { holiday } : {}),
      inCurrentMonth: true,
      isToday: date === todayIso,
    });
  }

  const totalCells = cells.length <= 35 ? 35 : 42;
  const remaining = totalCells - cells.length;
  for (let day = 1; day <= remaining; day++) {
    const date = toAdIso(nextMonth.year, nextMonth.month, day);
    const holiday = getNepalHolidayByBsDate(nextMonth.year, nextMonth.month, day);
    cells.push({
      date,
      day,
      weekday: cells.length % 7,
      secondaryLabel: formatAdHint(date),
      ...(holiday ? { holiday } : {}),
      inCurrentMonth: false,
      isToday: date === todayIso,
    });
  }

  return cells;
}

export function getDisplayMonth(anchorDate: string, system: CalendarSystem): CalendarMonth {
  if (system === "bs") {
    const bs = toBsDate(anchorDate);
    return { year: bs.year, month: bs.month };
  }

  return getMonthFromDate(anchorDate);
}

export function getDisplayYear(anchorDate: string, system: CalendarSystem): number {
  if (system === "bs") {
    return toBsDate(anchorDate).year;
  }

  return parseIsoDate(anchorDate).year;
}

export function buildWeekGridForSystem(
  anchorDate: string,
  system: CalendarSystem,
  todayIso: string,
): CalendarDayCell[] {
  const anchorMonth = getDisplayMonth(anchorDate, system);
  const weekStart = getWeekStartIso(anchorDate);

  if (system === "bs") {
    return Array.from({ length: 7 }, (_, index) => {
      const date = shiftIsoDateByDays(weekStart, index);
      const bs = toBsDate(date);
      const holiday = getNepalHolidayByBsDate(bs.year, bs.month, bs.day);
      return {
        date,
        day: bs.day,
        weekday: index,
        secondaryLabel: formatAdHint(date),
        inCurrentMonth: bs.year === anchorMonth.year && bs.month === anchorMonth.month,
        isToday: date === todayIso,
        ...(holiday ? { holiday } : {}),
      };
    });
  }

  return buildWeekGrid(anchorDate, todayIso).map((cell) => {
    const holiday = getNepalHoliday(cell.date);
    let secondaryLabel: string | undefined;
    try {
      secondaryLabel = formatBsHint(cell.date);
    } catch {
      secondaryLabel = undefined;
    }
    return {
      ...cell,
      ...(secondaryLabel ? { secondaryLabel } : {}),
      ...(holiday ? { holiday } : {}),
    };
  });
}

export function buildMonthGridForSystem(
  month: CalendarMonth,
  system: CalendarSystem,
  todayIso: string,
): CalendarDayCell[] {
  if (system === "bs") {
    return buildBsMonthGrid(month, todayIso);
  }

  return buildMonthGrid(month, todayIso).map((cell) => {
    let secondaryLabel: string | undefined;
    try {
      secondaryLabel = formatBsHint(cell.date);
    } catch {
      secondaryLabel = undefined;
    }
    return {
      ...cell,
      ...(secondaryLabel ? { secondaryLabel } : {}),
    };
  });
}

export function getMonthStartAdIso(year: number, month: number, system: CalendarSystem): string {
  if (system === "bs") {
    return toAdIso(year, month, 1);
  }

  return formatIsoDate(year, month, 1);
}

export function formatMonthNameForSystem(
  year: number,
  month: number,
  system: CalendarSystem,
): string {
  if (system === "bs") {
    return formatBsMonthName(month);
  }

  return formatMonthName(year, month);
}

export function formatDayHeadingForSystem(adIso: string, system: CalendarSystem): string {
  if (system === "bs") {
    return formatBsDayHeading(adIso);
  }

  return formatDayHeading(adIso);
}

export function shiftAnchorDateForSystem(
  anchorDate: string,
  view: CalendarViewMode,
  system: CalendarSystem,
  delta: number,
): string {
  if (view === "week") {
    return shiftAnchorDate(anchorDate, "week", delta);
  }

  if (system === "ad") {
    return shiftAnchorDate(anchorDate, view, delta);
  }

  const bs = toBsDate(anchorDate);

  if (view === "month") {
    const next = shiftMonth({ year: bs.year, month: bs.month }, delta);
    const maxDay = getBsDaysInMonth(next.year, next.month);
    return toAdIso(next.year, next.month, Math.min(bs.day, maxDay));
  }

  const nextYear = bs.year + delta;
  const maxDay = getBsDaysInMonth(nextYear, bs.month);
  return toAdIso(nextYear, bs.month, Math.min(bs.day, maxDay));
}

export function formatHeadingForSystem(
  anchorDate: string,
  view: CalendarViewMode,
  system: CalendarSystem,
): string {
  if (system === "ad") {
    return formatViewHeading(anchorDate, view);
  }

  if (view === "week") {
    const start = getWeekStartIso(anchorDate);
    const end = shiftIsoDateByDays(start, 6);
    const startBs = toBsDate(start);
    const endBs = toBsDate(end);
    if (startBs.year === endBs.year && startBs.month === endBs.month) {
      return `${formatBsMonthLabel({ year: startBs.year, month: startBs.month })} ${startBs.day}–${endBs.day}`;
    }
    if (startBs.year === endBs.year) {
      return `${formatBsMonthName(startBs.month)} ${startBs.day} – ${formatBsMonthName(endBs.month)} ${endBs.day}, ${endBs.year}`;
    }
    return `${formatBsMonthName(startBs.month)} ${startBs.day}, ${startBs.year} – ${formatBsMonthName(endBs.month)} ${endBs.day}, ${endBs.year}`;
  }

  if (view === "month") {
    const bs = toBsDate(anchorDate);
    return formatBsMonthLabel({ year: bs.year, month: bs.month });
  }

  return String(toBsDate(anchorDate).year);
}
