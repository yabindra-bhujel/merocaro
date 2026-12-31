import {
  normalizeNonNegativeAmount,
  roundRupees,
} from "../../../utils/currency";
import type {
  CompoundFrequency,
  InterestGrowthRow,
  InterestInput,
  InterestResult,
} from "../types";

const MAX_SCHEDULE_YEARS = 50;
const MS_PER_DAY = 86_400_000;

const COMPOUNDS_PER_YEAR: Record<CompoundFrequency, number> = {
  monthly: 12,
  quarterly: 4,
  half_yearly: 2,
  yearly: 1,
};

function parseUtcMidnight(adIso: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(adIso.trim());
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const ms = Date.UTC(year, month - 1, day);
  const check = new Date(ms);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return ms;
}

/**
 * Returns the whole-day difference between two canonical AD ISO dates using
 * UTC midnight so DST transitions never shift day counts.
 */
export function diffAdDays(startAdIso: string, endAdIso: string): number | null {
  const startMs = parseUtcMidnight(startAdIso);
  const endMs = parseUtcMidnight(endAdIso);
  if (startMs === null || endMs === null) {
    return null;
  }
  return Math.round((endMs - startMs) / MS_PER_DAY);
}

export function durationToYears(
  years: number,
  months: number,
  days: number,
): number {
  const y = normalizeNonNegativeAmount(years);
  const m = normalizeNonNegativeAmount(months);
  const d = normalizeNonNegativeAmount(days);
  return y + m / 12 + d / 365;
}

function computeBalanceAtYear(
  principal: number,
  annualRateDecimal: number,
  years: number,
  method: InterestInput["method"],
  compoundsPerYear: number,
): number {
  if (method === "simple") {
    return roundRupees(principal * (1 + annualRateDecimal * years));
  }
  return roundRupees(
    principal * (1 + annualRateDecimal / compoundsPerYear) ** (compoundsPerYear * years),
  );
}

/**
 * Calculates simple or compound interest (supporting both annual `% / yr` and
 * Nepal's local `Rs. per 100 / month` Byaj rate) plus an annual growth table.
 */
export function calculateInterest(input: InterestInput): InterestResult {
  const principal = normalizeNonNegativeAmount(input.principal);
  const rawRate = normalizeNonNegativeAmount(input.rateValue);
  const annualRatePercent =
    input.rateUnit === "monthly_per_100"
      ? roundRupees(rawRate * 12)
      : rawRate;
  const monthlyRatePer100 = roundRupees(annualRatePercent / 12);
  const totalYears =
    Number.isFinite(input.totalYears) && input.totalYears > 0
      ? Math.min(MAX_SCHEDULE_YEARS, input.totalYears)
      : 0;

  if (principal <= 0 || totalYears <= 0) {
    return {
      principal,
      annualRatePercent,
      monthlyRatePer100,
      totalYears,
      interestAmount: 0,
      totalAmount: principal,
      principalSharePercent: principal > 0 ? 100 : 0,
      interestSharePercent: 0,
      schedule: [],
    };
  }

  const annualRateDecimal = annualRatePercent / 100;
  const compoundsPerYear = COMPOUNDS_PER_YEAR[input.compoundFrequency];
  const totalAmount = computeBalanceAtYear(
    principal,
    annualRateDecimal,
    totalYears,
    input.method,
    compoundsPerYear,
  );
  const interestAmount = roundRupees(Math.max(0, totalAmount - principal));

  const schedule: InterestGrowthRow[] = [];
  const fullSteps = Math.ceil(totalYears);
  let openingBalance = principal;

  for (let year = 1; year <= fullSteps; year += 1) {
    const endYear = Math.min(year, totalYears);
    const closingBalance =
      year === fullSteps
        ? totalAmount
        : computeBalanceAtYear(
            principal,
            annualRateDecimal,
            endYear,
            input.method,
            compoundsPerYear,
          );
    const interestEarned = roundRupees(
      Math.max(0, closingBalance - openingBalance),
    );
    schedule.push({
      year,
      openingBalance,
      interestEarned,
      closingBalance,
    });
    openingBalance = closingBalance;
  }

  const principalSharePercent =
    totalAmount > 0 ? roundRupees((principal / totalAmount) * 100) : 0;
  const interestSharePercent =
    totalAmount > 0 ? roundRupees(100 - principalSharePercent) : 0;

  return {
    principal,
    annualRatePercent,
    monthlyRatePer100,
    totalYears,
    interestAmount,
    totalAmount,
    principalSharePercent,
    interestSharePercent,
    schedule,
  };
}
