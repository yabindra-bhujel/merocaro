export type InterestMethod = "simple" | "compound";
export type RateUnit = "annual_percent" | "monthly_per_100";
export type CompoundFrequency = "monthly" | "quarterly" | "half_yearly" | "yearly";
export type PeriodMode = "duration" | "dates";

export interface InterestInput {
  principal: number;
  rateValue: number;
  rateUnit: RateUnit;
  method: InterestMethod;
  compoundFrequency: CompoundFrequency;
  totalYears: number;
}

export interface InterestGrowthRow {
  year: number;
  openingBalance: number;
  interestEarned: number;
  closingBalance: number;
}

export interface InterestResult {
  principal: number;
  annualRatePercent: number;
  monthlyRatePer100: number;
  totalYears: number;
  interestAmount: number;
  totalAmount: number;
  principalSharePercent: number;
  interestSharePercent: number;
  schedule: readonly InterestGrowthRow[];
}
