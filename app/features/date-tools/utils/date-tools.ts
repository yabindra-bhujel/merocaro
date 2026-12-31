import {
  BS_MONTH_NAMES,
  type CalendarSystemPreference,
  type DateParts,
  formatIsoParts,
  getBsDaysInMonth,
  parseIsoParts,
  toAdIso,
  toBsDate,
} from "~/lib/nepali-date";

export type ConversionDirection = "bs-to-ad" | "ad-to-bs";
export type DateToolsTab = "converter" | "calculator";
export type CalculatorMode = "age" | "difference" | "offset";
export type OffsetDirection = "add" | "subtract";
export type OffsetUnit = "days" | "weeks" | "months";

const WEEKDAY_FORMATTER = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
});

const AD_READABLE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

const MS_PER_DAY = 86_400_000;
const SUPPORTED_BS_RANGE_LABEL = "2000-01-01 to 2090-12-30";
const BS_DATE_RANGE_ERROR = `Date must be a valid BS date within ${SUPPORTED_BS_RANGE_LABEL}.`;
const AD_DATE_RANGE_ERROR =
  "Date must be a valid AD date supported by BS 2000–2090 (approx. 1943–2034).";

/** Returns whole calendar days between two AD ISO dates using UTC to avoid DST drift. */
function toUtcDayIndex(adIso: string): number {
  const { year, month, day } = parseIsoParts(adIso);
  return Math.floor(Date.UTC(year, month - 1, day) / MS_PER_DAY);
}

function getDatePartsForSystem(
  adIso: string,
  system: CalendarSystemPreference,
): DateParts {
  return system === "bs" ? toBsDate(adIso) : parseIsoParts(adIso);
}

function toAdIsoFromSystemParts(
  year: number,
  month: number,
  day: number,
  system: CalendarSystemPreference,
): string {
  return system === "bs"
    ? toAdIso(year, month, day)
    : formatIsoParts(year, month, day);
}

function clampDayToSystemMonth(
  year: number,
  month: number,
  day: number,
  system: CalendarSystemPreference,
): number {
  const maxDay = getDaysInSystemMonth(year, month, system);
  return Math.min(day, maxDay);
}

function shiftDateByMonths(
  adIso: string,
  deltaMonths: number,
  system: CalendarSystemPreference,
): string {
  const base = getDatePartsForSystem(adIso, system);
  const totalMonths = base.year * 12 + (base.month - 1) + deltaMonths;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = (((totalMonths % 12) + 12) % 12) + 1;
  // Clamp days like AD Feb 29 or BS 32 to the target month's last valid day.
  const targetDay = clampDayToSystemMonth(
    targetYear,
    targetMonth,
    base.day,
    system,
  );
  return toAdIsoFromSystemParts(targetYear, targetMonth, targetDay, system);
}

function parseFlexibleParts(raw: string): DateParts | null {
  const trimmed = raw.trim();
  const match = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(trimmed);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day)
  ) {
    return null;
  }
  return { year, month, day };
}

export function parseAdDateInput(raw: string): string | null {
  const parts = parseFlexibleParts(raw);
  if (!parts) {
    return null;
  }
  const { year, month, day } = parts;
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const candidate = new Date(Date.UTC(year, month - 1, day));
  if (
    candidate.getUTCFullYear() !== year ||
    candidate.getUTCMonth() !== month - 1 ||
    candidate.getUTCDate() !== day
  ) {
    return null;
  }
  const iso = formatIsoParts(year, month, day);
  try {
    toBsDate(iso);
  } catch {
    return null;
  }
  return iso;
}

export function parseBsDateInput(raw: string): string | null {
  const parts = parseFlexibleParts(raw);
  if (!parts) {
    return null;
  }
  const { year, month, day } = parts;
  if (month < 1 || month > 12 || day < 1 || day > 32) {
    return null;
  }
  try {
    const adIso = toAdIso(year, month, day);
    // Round-trip check catches invalid BS days (e.g., 32) that the library silently rolls over.
    const roundTrip = toBsDate(adIso);
    if (
      roundTrip.year !== year ||
      roundTrip.month !== month ||
      roundTrip.day !== day
    ) {
      return null;
    }
    return adIso;
  } catch {
    return null;
  }
}

export function parseDateInput(
  raw: string,
  system: CalendarSystemPreference,
): string | null {
  return system === "bs" ? parseBsDateInput(raw) : parseAdDateInput(raw);
}

export function formatBsIso(adIso: string): string {
  const bs = toBsDate(adIso);
  return formatIsoParts(bs.year, bs.month, bs.day);
}

export function formatBsReadable(adIso: string): string {
  const bs = toBsDate(adIso);
  const monthName = BS_MONTH_NAMES[bs.month - 1] ?? BS_MONTH_NAMES[0];
  return `${monthName} ${bs.day}, ${bs.year}`;
}

function toLocalJsDate(adIso: string): Date {
  const { year, month, day } = parseIsoParts(adIso);
  return new Date(year, month - 1, day);
}

export function formatAdReadable(adIso: string): string {
  return AD_READABLE_FORMATTER.format(toLocalJsDate(adIso));
}

export function formatWeekday(adIso: string): string {
  return WEEKDAY_FORMATTER.format(toLocalJsDate(adIso));
}

export function getDaysInAdMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function getDaysInSystemMonth(
  year: number,
  month: number,
  system: CalendarSystemPreference,
): number {
  return system === "bs"
    ? getBsDaysInMonth(year, month)
    : getDaysInAdMonth(year, month);
}

export function getDayOffsetFromToday(adIso: string, todayIso: string): number {
  return toUtcDayIndex(adIso) - toUtcDayIndex(todayIso);
}

export interface ConvertedDateResult {
  input: string;
  adIso: string;
  bsIso: string;
  targetIso: string;
  targetReadable: string;
  sourceIso: string;
  sourceReadable: string;
  weekday: string;
  offsetFromToday: number;
}

export function convertDate(
  raw: string,
  direction: ConversionDirection,
  todayIso: string,
): ConvertedDateResult | { error: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { error: "Enter a date (YYYY-MM-DD)." };
  }

  const sourceSystem: CalendarSystemPreference =
    direction === "bs-to-ad" ? "bs" : "ad";
  const adIso = parseDateInput(trimmed, sourceSystem);

  if (!adIso) {
    return {
      error: sourceSystem === "bs" ? BS_DATE_RANGE_ERROR : AD_DATE_RANGE_ERROR,
    };
  }

  let bsIso: string;
  let bsReadable: string;
  try {
    bsIso = formatBsIso(adIso);
    bsReadable = formatBsReadable(adIso);
  } catch {
    return {
      error: `Date is outside the supported BS range (${SUPPORTED_BS_RANGE_LABEL}).`,
    };
  }
  const adReadable = formatAdReadable(adIso);

  return {
    input: trimmed,
    adIso,
    bsIso,
    sourceIso: sourceSystem === "bs" ? bsIso : adIso,
    sourceReadable: sourceSystem === "bs" ? bsReadable : adReadable,
    targetIso: sourceSystem === "bs" ? adIso : bsIso,
    targetReadable: sourceSystem === "bs" ? adReadable : bsReadable,
    weekday: formatWeekday(adIso),
    offsetFromToday: getDayOffsetFromToday(adIso, todayIso),
  };
}

export interface BatchConversionRow {
  lineNumber: number;
  input: string;
  resultIso?: string;
  readable?: string;
  weekday?: string;
  error?: string;
}

export function convertDateBatch(
  rawText: string,
  direction: ConversionDirection,
  todayIso: string,
): BatchConversionRow[] {
  const lines = rawText.split(/\r?\n/);
  const rows: BatchConversionRow[] = [];

  lines.forEach((line, index) => {
    const trimmed = line.trim();
    if (!trimmed) {
      return;
    }
    const result = convertDate(trimmed, direction, todayIso);
    if ("error" in result) {
      rows.push({
        lineNumber: index + 1,
        input: trimmed,
        error: result.error,
      });
      return;
    }
    rows.push({
      lineNumber: index + 1,
      input: trimmed,
      resultIso: result.targetIso,
      readable: result.targetReadable,
      weekday: result.weekday,
    });
  });

  return rows;
}

export function formatBatchResults(
  rows: readonly BatchConversionRow[],
): string {
  return rows.map((row) => (row.error ? "ERROR" : (row.resultIso ?? ""))).join("\n");
}

export interface DateDifferenceResult {
  years: number;
  months: number;
  days: number;
  totalDays: number;
  weeks: number;
  remainingDays: number;
  isInverted: boolean;
  startAdIso: string;
  endAdIso: string;
  startBsIso: string;
  endBsIso: string;
}

/**
 * Computes the calendar breakdown (years, months, days) between two AD ISO
 * dates using either BS or AD month lengths.
 */
export function calculateDateDifference(
  startAdIso: string,
  endAdIso: string,
  system: CalendarSystemPreference,
): DateDifferenceResult {
  const startDay = toUtcDayIndex(startAdIso);
  const endDay = toUtcDayIndex(endAdIso);
  const isInverted = endDay < startDay;
  const fromAd = isInverted ? endAdIso : startAdIso;
  const toAd = isInverted ? startAdIso : endAdIso;

  const fromParts = getDatePartsForSystem(fromAd, system);
  const toParts = getDatePartsForSystem(toAd, system);

  let years = toParts.year - fromParts.year;
  let months = toParts.month - fromParts.month;
  let days = toParts.day - fromParts.day;

  if (days < 0) {
    months -= 1;
    const prevMonth = toParts.month === 1 ? 12 : toParts.month - 1;
    const prevYear = toParts.month === 1 ? toParts.year - 1 : toParts.year;
    let borrowDays = 30;
    try {
      borrowDays = getDaysInSystemMonth(prevYear, prevMonth, system);
    } catch {
      borrowDays = 30;
    }
    days += borrowDays;
  }

  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const totalDays = Math.abs(endDay - startDay);
  const weeks = Math.floor(totalDays / 7);
  const remainingDays = totalDays % 7;

  return {
    years,
    months,
    days,
    totalDays,
    weeks,
    remainingDays,
    isInverted,
    startAdIso,
    endAdIso,
    startBsIso: formatBsIso(startAdIso),
    endBsIso: formatBsIso(endAdIso),
  };
}

export interface AgeCalculationResult extends DateDifferenceResult {
  nextBirthdayAdIso: string | null;
  nextBirthdayBsIso: string | null;
  daysUntilNextBirthday: number | null;
}

function getNextBirthdayAdIso(
  birthAdIso: string,
  asOfAdIso: string,
  system: CalendarSystemPreference,
): string | null {
  try {
    const birthParts = getDatePartsForSystem(birthAdIso, system);
    const asOfParts = getDatePartsForSystem(asOfAdIso, system);
    const asOfDay = toUtcDayIndex(asOfAdIso);

    for (let yearOffset = 0; yearOffset <= 2; yearOffset++) {
      const targetYear = asOfParts.year + yearOffset;
      // Clamp birthdays on Feb 29 or 32nd BS days when the target year lacks them.
      const targetDay = clampDayToSystemMonth(
        targetYear,
        birthParts.month,
        birthParts.day,
        system,
      );
      const candidateAd = toAdIsoFromSystemParts(
        targetYear,
        birthParts.month,
        targetDay,
        system,
      );
      if (toUtcDayIndex(candidateAd) >= asOfDay) {
        return candidateAd;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function calculateAgeAtDate(
  birthAdIso: string,
  asOfAdIso: string,
  system: CalendarSystemPreference,
): AgeCalculationResult {
  const diff = calculateDateDifference(birthAdIso, asOfAdIso, system);
  const nextBirthdayAdIso = diff.isInverted
    ? null
    : getNextBirthdayAdIso(birthAdIso, asOfAdIso, system);

  return {
    ...diff,
    nextBirthdayAdIso,
    nextBirthdayBsIso: nextBirthdayAdIso ? formatBsIso(nextBirthdayAdIso) : null,
    daysUntilNextBirthday: nextBirthdayAdIso
      ? toUtcDayIndex(nextBirthdayAdIso) - toUtcDayIndex(asOfAdIso)
      : null,
  };
}

export function formatRelativeDays(offset: number): string {
  if (offset === 0) {
    return "Today";
  }
  const abs = Math.abs(offset);
  const unit = abs === 1 ? "day" : "days";
  return offset > 0 ? `In ${abs} ${unit}` : `${abs} ${unit} ago`;
}

export interface DateOffsetResult {
  adIso: string;
  bsIso: string;
  adReadable: string;
  bsReadable: string;
  weekday: string;
  offsetFromToday: number;
}

export function calculateDateOffset(
  baseAdIso: string,
  amount: number,
  unit: OffsetUnit,
  direction: OffsetDirection,
  system: CalendarSystemPreference,
  todayIso: string,
): DateOffsetResult | { error: string } {
  if (!Number.isFinite(amount) || !Number.isInteger(amount) || amount < 0) {
    return { error: "Enter a whole number (0 or greater)." };
  }

  const signed = direction === "subtract" ? -amount : amount;
  let resultAdIso: string;

  try {
    if (unit === "days" || unit === "weeks") {
      const deltaDays = unit === "weeks" ? signed * 7 : signed;
      const base = parseIsoParts(baseAdIso);
      const next = new Date(
        Date.UTC(base.year, base.month - 1, base.day + deltaDays),
      );
      resultAdIso = formatIsoParts(
        next.getUTCFullYear(),
        next.getUTCMonth() + 1,
        next.getUTCDate(),
      );
    } else {
      resultAdIso = shiftDateByMonths(baseAdIso, signed, system);
    }

    const bsIso = formatBsIso(resultAdIso);
    return {
      adIso: resultAdIso,
      bsIso,
      adReadable: formatAdReadable(resultAdIso),
      bsReadable: formatBsReadable(resultAdIso),
      weekday: formatWeekday(resultAdIso),
      offsetFromToday: getDayOffsetFromToday(resultAdIso, todayIso),
    };
  } catch {
    return {
      error: "Result falls outside the supported BS range (2000–2090).",
    };
  }
}
