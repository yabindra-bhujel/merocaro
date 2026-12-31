import {
  normalizeNonNegativeAmount,
  roundRupees,
} from "../../utils/currency";
import type { EmiInput, EmiResult, EmiScheduleRow } from "../types";

const MAX_TENURE_MONTHS = 600; // 50 years upper bound to avoid runaway schedules

function toTotalMonths(tenureValue: number, unit: EmiInput["tenureUnit"]): number {
  if (!Number.isFinite(tenureValue) || tenureValue <= 0) {
    return 0;
  }
  const rawMonths =
    unit === "years" ? Math.round(tenureValue * 12) : Math.round(tenureValue);
  return Math.max(0, Math.min(MAX_TENURE_MONTHS, rawMonths));
}

function aggregateYearlySchedule(
  monthlySchedule: readonly EmiScheduleRow[],
): EmiScheduleRow[] {
  const yearly: EmiScheduleRow[] = [];

  for (let i = 0; i < monthlySchedule.length; i += 12) {
    const slice = monthlySchedule.slice(i, i + 12);
    let principalPaid = 0;
    let interestPaid = 0;
    let totalPayment = 0;

    for (const row of slice) {
      principalPaid += row.principalPaid;
      interestPaid += row.interestPaid;
      totalPayment += row.totalPayment;
    }

    yearly.push({
      period: yearly.length + 1,
      principalPaid: roundRupees(principalPaid),
      interestPaid: roundRupees(interestPaid),
      totalPayment: roundRupees(totalPayment),
      endingBalance: slice.at(-1)?.endingBalance ?? 0,
    });
  }

  return yearly;
}

/**
 * Calculates reducing-balance loan EMI and generates month-by-month and yearly
 * amortization schedules. The final installment absorbs rounding drift so the
 * ending balance always reaches exactly 0.
 */
export function calculateEmi(input: EmiInput): EmiResult {
  const principal = normalizeNonNegativeAmount(input.principal);
  const annualRatePercent = normalizeNonNegativeAmount(input.annualRatePercent);
  const totalMonths = toTotalMonths(input.tenureValue, input.tenureUnit);

  if (principal <= 0 || totalMonths <= 0) {
    return {
      principal,
      annualRatePercent,
      totalMonths,
      monthlyEmi: 0,
      totalInterest: 0,
      totalPayment: 0,
      principalSharePercent: 0,
      interestSharePercent: 0,
      monthlySchedule: [],
      yearlySchedule: [],
    };
  }

  const monthlyRate = annualRatePercent / 100 / 12;
  const rawEmi =
    monthlyRate === 0
      ? principal / totalMonths
      : (principal * monthlyRate * (1 + monthlyRate) ** totalMonths) /
        ((1 + monthlyRate) ** totalMonths - 1);
  const monthlyEmi = roundRupees(rawEmi);

  const monthlySchedule: EmiScheduleRow[] = [];
  let remainingBalance = principal;
  let totalInterest = 0;

  for (let month = 1; month <= totalMonths; month += 1) {
    const interestPaid =
      monthlyRate === 0 ? 0 : roundRupees(remainingBalance * monthlyRate);
    const isFinalMonth = month === totalMonths;
    const rawPrincipalPaid = isFinalMonth
      ? remainingBalance
      : roundRupees(Math.max(0, monthlyEmi - interestPaid));
    const principalPaid = Math.min(remainingBalance, rawPrincipalPaid);
    const totalPayment = roundRupees(principalPaid + interestPaid);
    remainingBalance = isFinalMonth
      ? 0
      : roundRupees(Math.max(0, remainingBalance - principalPaid));

    totalInterest = roundRupees(totalInterest + interestPaid);
    monthlySchedule.push({
      period: month,
      principalPaid,
      interestPaid,
      totalPayment,
      endingBalance: remainingBalance,
    });
  }

  const totalPayment = roundRupees(principal + totalInterest);
  const principalSharePercent =
    totalPayment > 0 ? roundRupees((principal / totalPayment) * 100) : 0;
  const interestSharePercent =
    totalPayment > 0 ? roundRupees(100 - principalSharePercent) : 0;

  return {
    principal,
    annualRatePercent,
    totalMonths,
    monthlyEmi,
    totalInterest,
    totalPayment,
    principalSharePercent,
    interestSharePercent,
    monthlySchedule,
    yearlySchedule: aggregateYearlySchedule(monthlySchedule),
  };
}
