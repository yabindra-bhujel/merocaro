import NepaliDate from "nepali-date-converter";

import { getNepalHolidayByBsDate } from "../data/nepal-holidays";
import type {
  CalendarDayCell,
  CalendarMonth,
  CalendarSystem,
  CalendarViewMode,
} from "../types";
import {
  buildMonthGrid,
  formatDayHeading,
  formatIsoDate,
  formatMonthName,
  formatViewHeading,
  getMonthFromDate,
  parseIsoDate,
  shiftAnchorDate,
  shiftMonth,
} from "./date-grid";

export const NEPAL_TIME_ZONE = "Asia/Kathmandu";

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

const LONG_WEEKDAY_FORMATTER = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
});

const SHORT_AD_MONTH_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
});

function toLocalJsDate(adIso: string): Date {
  const { year, month, day } = parseIsoDate(adIso);
  return new Date(year, month - 1, day);
}

function fromJsDateToAdIso(date: Date): string {
  return formatIsoDate(date.getFullYear(), date.getMonth() + 1, date.getDate());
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

export function getTodayIsoForSystem(
  system: CalendarSystem,
  now: Date = new Date(),
): string {
  return getNowInTimeZone(
    system === "bs" ? NEPAL_TIME_ZONE : undefined,
    now,
  ).date;
}

export function getCurrentMinutesForSystem(
  system: CalendarSystem,
  now: Date = new Date(),
): number {
  return getNowInTimeZone(
    system === "bs" ? NEPAL_TIME_ZONE : undefined,
    now,
  ).minutesOfDay;
}

export function toBsDate(adIso: string): {
  year: number;
  month: number; // 1-12
  day: number;
} {
  const bs = new NepaliDate(toLocalJsDate(adIso)).getBS();
  return {
    year: bs.year,
    month: bs.month + 1,
    day: bs.date,
  };
}

export function toAdIso(bsYear: number, bsMonth: number, bsDay: number): string {
  const nd = new NepaliDate(bsYear, bsMonth - 1, bsDay);
  return fromJsDateToAdIso(nd.toJsDate());
}

export function getBsDaysInMonth(bsYear: number, bsMonth: number): number {
  const startAd = new NepaliDate(bsYear, bsMonth - 1, 1).toJsDate();
  const next = shiftMonth({ year: bsYear, month: bsMonth }, 1);
  const nextStartAd = new NepaliDate(next.year, next.month - 1, 1).toJsDate();
  return Math.round((nextStartAd.getTime() - startAd.getTime()) / 86_400_000);
}

export function formatBsMonthName(month: number): string {
  return BS_MONTH_NAMES[month - 1] ?? BS_MONTH_NAMES[0];
}

export function formatBsMonthLabel({ year, month }: CalendarMonth): string {
  return `${formatBsMonthName(month)} ${year}`;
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

function formatAdHint(adIso: string): string {
  const { day } = parseIsoDate(adIso);
  if (day === 1) {
    const shortMonth = SHORT_AD_MONTH_FORMATTER.format(toLocalJsDate(adIso));
    return `${shortMonth} 1`;
  }
  return String(day);
}

export function getNepalHoliday(adIso: string): string | null {
  const bs = toBsDate(adIso);
  return getNepalHolidayByBsDate(bs.year, bs.month, bs.day);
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
    const holiday = getNepalHolidayByBsDate(
      prevMonth.year,
      prevMonth.month,
      day,
    );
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
    const holiday = getNepalHolidayByBsDate(
      nextMonth.year,
      nextMonth.month,
      day,
    );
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

export function getDisplayMonth(
  anchorDate: string,
  system: CalendarSystem,
): CalendarMonth {
  if (system === "bs") {
    const bs = toBsDate(anchorDate);
    return { year: bs.year, month: bs.month };
  }

  return getMonthFromDate(anchorDate);
}

export function getDisplayYear(
  anchorDate: string,
  system: CalendarSystem,
): number {
  if (system === "bs") {
    return toBsDate(anchorDate).year;
  }

  return parseIsoDate(anchorDate).year;
}

export function buildMonthGridForSystem(
  month: CalendarMonth,
  system: CalendarSystem,
  todayIso: string,
): CalendarDayCell[] {
  if (system === "bs") {
    return buildBsMonthGrid(month, todayIso);
  }

  return buildMonthGrid(month, todayIso);
}

export function getMonthStartAdIso(
  year: number,
  month: number,
  system: CalendarSystem,
): string {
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

export function formatDayHeadingForSystem(
  adIso: string,
  system: CalendarSystem,
): string {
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

  if (view === "month") {
    const bs = toBsDate(anchorDate);
    return formatBsMonthLabel({ year: bs.year, month: bs.month });
  }

  return String(toBsDate(anchorDate).year);
}
