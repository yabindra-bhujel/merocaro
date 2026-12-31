export type PayFrequency = "monthly" | "annual";
export type RemoteAreaCategory = "none" | "A" | "B" | "C" | "D" | "E";

export interface TaxSlabDefinition {
  /** Upper cumulative taxable income limit (NPR), or null for the top unbounded slab. */
  upTo: number | null;
  /** Marginal tax rate as a decimal (e.g., 0.1 for 10%). */
  rate: number;
  /** True for the first Social Security Tax slab waived for SSF contributors. */
  isSocialSecurityTax?: boolean;
}

export interface TaxDeductionLimits {
  retirementCap: number;
  retirementIncomeFraction: number;
  lifeInsuranceCap: number;
  healthInsuranceCap: number;
  buildingInsuranceCap: number;
  donationCap: number;
  donationIncomeFraction: number;
  remoteAreaDeductions: Record<RemoteAreaCategory, number>;
  disabilityFirstSlabMultiplier: number;
  pensionFirstSlabFraction: number;
  medicalCreditRate: number;
  medicalCreditCap: number;
  femaleRebateRate: number;
}

export interface TaxRulesConfig {
  slabs: readonly TaxSlabDefinition[];
  deductions: TaxDeductionLimits;
}

export interface SalaryTaxInput {
  frequency: PayFrequency;
  salaryAmount: number;
  annualBonus: number;
  retirementContribution: number;
  lifeInsurance: number;
  healthInsurance: number;
  buildingInsurance: number;
  donation: number;
  remoteAreaCategory: RemoteAreaCategory;
  pensionIncome: number;
  medicalExpenses: number;
  isDisabled: boolean;
  isSsfContributor: boolean;
  isFemaleEmployee: boolean;
}

export interface SalaryTaxSlabBreakdown {
  from: number;
  to: number | null;
  rate: number;
  appliedRate: number;
  taxableAmount: number;
  tax: number;
  waivedBySsf: boolean;
}

export interface SalaryTaxResult {
  annualGrossIncome: number;
  retirementAllowance: number;
  retirementMaxCap: number;
  lifeInsuranceAllowance: number;
  healthInsuranceAllowance: number;
  buildingInsuranceAllowance: number;
  remoteAreaAllowance: number;
  pensionAllowance: number;
  pensionMaxCap: number;
  donationAllowance: number;
  donationMaxCap: number;
  totalDeductions: number;
  annualTaxableIncome: number;
  slabBreakdown: readonly SalaryTaxSlabBreakdown[];
  grossAnnualTax: number;
  femaleRebateAmount: number;
  medicalTaxCredit: number;
  netAnnualTax: number;
  netMonthlyTax: number;
  annualTakeHomeAfterTax: number;
  monthlyTakeHomeAfterTax: number;
  effectiveTaxRate: number;
  marginalTaxRate: number;
}
