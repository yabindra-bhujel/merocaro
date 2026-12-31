export type TenureUnit = "years" | "months";
export type ScheduleView = "yearly" | "monthly";

export interface EmiInput {
  principal: number;
  annualRatePercent: number;
  tenureValue: number;
  tenureUnit: TenureUnit;
}

export interface EmiScheduleRow {
  period: number; // 1-based month or year index
  principalPaid: number;
  interestPaid: number;
  totalPayment: number;
  endingBalance: number;
}

export interface EmiResult {
  principal: number;
  annualRatePercent: number;
  totalMonths: number;
  monthlyEmi: number;
  totalInterest: number;
  totalPayment: number;
  principalSharePercent: number;
  interestSharePercent: number;
  monthlySchedule: readonly EmiScheduleRow[];
  yearlySchedule: readonly EmiScheduleRow[];
}
