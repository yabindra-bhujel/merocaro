import type { CalendarDayCell, CalendarMonth, CalendarViewMode } from "../types";

export const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

const MONTH_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
});

const SHORT_MONTH_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "long",
});

const DAY_HEADING_FORMATTER = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
  year: "numeric",
});

const COMPACT_DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

const SHORT_WEEKDAY_FORMATTER = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
});

export function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export function formatIsoDate(year: number, month: number, day: number): string {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

export function parseIsoDate(isoDate: string): {
  year: number;
  month: number;
  day: number;
} {
  const [year, month, day] = isoDate.split("-").map(Number);
  return { year, month, day };
}

function toLocalDate(isoDate: string): Date {
  const { year, month, day } = parseIsoDate(isoDate);
  return new Date(year, month - 1, day);
}

export function getMonthFromDate(isoDate: string): CalendarMonth {
  const { year, month } = parseIsoDate(isoDate);
  return { year, month };
}

export function shiftMonth(current: CalendarMonth, delta: number): CalendarMonth {
  const total = current.year * 12 + (current.month - 1) + delta;
  const year = Math.floor(total / 12);
  const month = (((total % 12) + 12) % 12) + 1;
  return { year, month };
}

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export function shiftIsoDateByDays(isoDate: string, deltaDays: number): string {
  const { year, month, day } = parseIsoDate(isoDate);
  const utc = Date.UTC(year, month - 1, day) + deltaDays * MS_PER_DAY;
  const next = new Date(utc);
  return formatIsoDate(next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate());
}

/** Sunday-start week containing `anchorDate`. */
export function getWeekStartIso(anchorDate: string): string {
  const weekday = toLocalDate(anchorDate).getDay();
  return shiftIsoDateByDays(anchorDate, -weekday);
}

export function shiftAnchorDate(anchorDate: string, view: CalendarViewMode, delta: number): string {
  if (view === "week") {
    return shiftIsoDateByDays(anchorDate, delta * 7);
  }

  const { year, month, day } = parseIsoDate(anchorDate);

  if (view === "month") {
    const next = shiftMonth({ year, month }, delta);
    const maxDay = getDaysInMonth(next.year, next.month);
    return formatIsoDate(next.year, next.month, Math.min(day, maxDay));
  }

  const nextYear = year + delta;
  const maxDay = getDaysInMonth(nextYear, month);
  return formatIsoDate(nextYear, month, Math.min(day, maxDay));
}

export function formatWeekRangeHeading(anchorDate: string): string {
  const start = getWeekStartIso(anchorDate);
  const end = shiftIsoDateByDays(start, 6);
  const startParts = parseIsoDate(start);
  const endParts = parseIsoDate(end);
  if (startParts.year === endParts.year) {
    if (startParts.month === endParts.month) {
      const monthLabel = SHORT_MONTH_FORMATTER.format(toLocalDate(start));
      return `${monthLabel} ${startParts.day}–${endParts.day}, ${startParts.year}`;
    }
    const startLabel = COMPACT_DATE_FORMATTER.format(toLocalDate(start));
    const endLabel = COMPACT_DATE_FORMATTER.format(toLocalDate(end));
    return `${startLabel} – ${endLabel}`;
  }
  const startLabel = COMPACT_DATE_FORMATTER.format(toLocalDate(start));
  const endLabel = COMPACT_DATE_FORMATTER.format(toLocalDate(end));
  return `${startLabel} – ${endLabel}`;
}

export function formatViewHeading(anchorDate: string, view: CalendarViewMode): string {
  if (view === "week") {
    return formatWeekRangeHeading(anchorDate);
  }

  if (view === "month") {
    return formatMonthLabel(getMonthFromDate(anchorDate));
  }

  return String(parseIsoDate(anchorDate).year);
}

export function buildWeekGrid(anchorDate: string, todayIso: string): CalendarDayCell[] {
  const weekStart = getWeekStartIso(anchorDate);
  const anchorMonth = getMonthFromDate(anchorDate);

  return Array.from({ length: 7 }, (_, index) => {
    const date = shiftIsoDateByDays(weekStart, index);
    const { day, month, year } = parseIsoDate(date);
    return {
      date,
      day,
      weekday: index,
      inCurrentMonth: year === anchorMonth.year && month === anchorMonth.month,
      isToday: date === todayIso,
    };
  });
}

export function formatMonthLabel({ year, month }: CalendarMonth): string {
  return MONTH_FORMATTER.format(new Date(year, month - 1, 1));
}

export function formatMonthName(year: number, month: number): string {
  return SHORT_MONTH_FORMATTER.format(new Date(year, month - 1, 1));
}

export function formatDayHeading(isoDate: string): string {
  return DAY_HEADING_FORMATTER.format(toLocalDate(isoDate));
}

export function formatCompactAdDate(isoDate: string): string {
  return COMPACT_DATE_FORMATTER.format(toLocalDate(isoDate));
}

export function formatShortWeekday(isoDate: string): string {
  return SHORT_WEEKDAY_FORMATTER.format(toLocalDate(isoDate));
}

const MS_PER_DAY = 86_400_000;

/** Returns whole calendar days (target - base) using UTC to avoid DST shifts. */
export function getDayOffset(targetIso: string, baseIso: string): number {
  const target = parseIsoDate(targetIso);
  const base = parseIsoDate(baseIso);
  const targetUtc = Math.floor(Date.UTC(target.year, target.month - 1, target.day) / MS_PER_DAY);
  const baseUtc = Math.floor(Date.UTC(base.year, base.month - 1, base.day) / MS_PER_DAY);
  return targetUtc - baseUtc;
}

export function formatMinutesAsClock(minutesOfDay: number): string {
  const normalized = ((minutesOfDay % 1440) + 1440) % 1440;
  return `${pad2(Math.floor(normalized / 60))}:${pad2(normalized % 60)}`;
}

export function buildMonthGrid(
  { year, month }: CalendarMonth,
  todayIso: string,
): CalendarDayCell[] {
  const firstWeekday = new Date(year, month - 1, 1).getDay(); // 0 = Sun
  const daysInCurrent = getDaysInMonth(year, month);
  const prevMonth = shiftMonth({ year, month }, -1);
  const nextMonth = shiftMonth({ year, month }, 1);
  const daysInPrev = getDaysInMonth(prevMonth.year, prevMonth.month);

  const cells: CalendarDayCell[] = [];

  for (let i = firstWeekday - 1; i >= 0; i--) {
    const day = daysInPrev - i;
    const date = formatIsoDate(prevMonth.year, prevMonth.month, day);
    cells.push({
      date,
      day,
      weekday: cells.length % 7,
      inCurrentMonth: false,
      isToday: date === todayIso,
    });
  }

  for (let day = 1; day <= daysInCurrent; day++) {
    const date = formatIsoDate(year, month, day);
    cells.push({
      date,
      day,
      weekday: cells.length % 7,
      inCurrentMonth: true,
      isToday: date === todayIso,
    });
  }

  const remaining = 42 - cells.length;
  for (let day = 1; day <= remaining; day++) {
    const date = formatIsoDate(nextMonth.year, nextMonth.month, day);
    cells.push({
      date,
      day,
      weekday: cells.length % 7,
      inCurrentMonth: false,
      isToday: date === todayIso,
    });
  }

  return cells;
}
