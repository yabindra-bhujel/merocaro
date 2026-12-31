import {
  normalizeNonNegativeAmount,
  roundRupees,
} from "../../utils/currency";
import { TAX_RULES } from "../data/tax-rules";
import type {
  SalaryTaxInput,
  SalaryTaxResult,
  SalaryTaxSlabBreakdown,
} from "../types";

function clampDeduction(raw: number, cap: number): number {
  return roundRupees(Math.min(normalizeNonNegativeAmount(raw), cap));
}

/**
 * Calculates Nepal personal employment income tax using progressive marginal
 * slabs and statutory deduction limits loaded from `data/tax-rules.json`.
 */
export function calculateSalaryTax(input: SalaryTaxInput): SalaryTaxResult {
  const { slabs, deductions } = TAX_RULES;

  const baseSalary = normalizeNonNegativeAmount(input.salaryAmount);
  const bonus = normalizeNonNegativeAmount(input.annualBonus);
  const annualGrossIncome = roundRupees(
    input.frequency === "monthly" ? baseSalary * 12 + bonus : baseSalary + bonus,
  );

  // Disability expands the first bracket by +50%; upper finite brackets shift
  // by the same delta so each subsequent band keeps its statutory width.
  const baseFirstSlabLimit = slabs[0]?.upTo ?? 0;
  const disabilityExtra = input.isDisabled
    ? roundRupees(
        baseFirstSlabLimit * (deductions.disabilityFirstSlabMultiplier - 1),
      )
    : 0;
  const effectiveFirstSlabLimit = baseFirstSlabLimit + disabilityExtra;

  // Combined cap for SSF, EPF, and CIT: lowest of actual contribution,
  // 1/3 of gross income, or the statutory NPR ceiling.
  const retirementIncomeCap = roundRupees(
    annualGrossIncome * deductions.retirementIncomeFraction,
  );
  const retirementMaxCap = Math.min(
    retirementIncomeCap,
    deductions.retirementCap,
  );
  const retirementAllowance = clampDeduction(
    input.retirementContribution,
    retirementMaxCap,
  );
  const lifeInsuranceAllowance = clampDeduction(
    input.lifeInsurance,
    deductions.lifeInsuranceCap,
  );
  const healthInsuranceAllowance = clampDeduction(
    input.healthInsurance,
    deductions.healthInsuranceCap,
  );
  const buildingInsuranceAllowance = clampDeduction(
    input.buildingInsurance,
    deductions.buildingInsuranceCap,
  );
  const remoteAreaAllowance =
    deductions.remoteAreaDeductions[input.remoteAreaCategory] ?? 0;

  const pensionMaxCap = roundRupees(
    effectiveFirstSlabLimit * deductions.pensionFirstSlabFraction,
  );
  const pensionAllowance = clampDeduction(input.pensionIncome, pensionMaxCap);

  // Section 12 donation cap is 5% of adjusted taxable income (before donation),
  // capped at the statutory ceiling.
  const preDonationDeductions = roundRupees(
    retirementAllowance +
      lifeInsuranceAllowance +
      healthInsuranceAllowance +
      buildingInsuranceAllowance +
      remoteAreaAllowance +
      pensionAllowance,
  );
  const adjustedTaxableIncome = roundRupees(
    Math.max(0, annualGrossIncome - preDonationDeductions),
  );
  const donationMaxCap = roundRupees(
    Math.min(
      adjustedTaxableIncome * deductions.donationIncomeFraction,
      deductions.donationCap,
    ),
  );
  const donationAllowance = clampDeduction(input.donation, donationMaxCap);

  const totalDeductions = roundRupees(
    preDonationDeductions + donationAllowance,
  );
  const annualTaxableIncome = roundRupees(
    Math.max(0, annualGrossIncome - totalDeductions),
  );

  const slabBreakdown: SalaryTaxSlabBreakdown[] = [];
  let lowerBound = 0;
  let grossAnnualTax = 0;
  let marginalTaxRate = 0;

  for (const slab of slabs) {
    const upperBound =
      slab.upTo === null ? null : slab.upTo + disabilityExtra;
    const bandWidth =
      upperBound === null ? Number.POSITIVE_INFINITY : upperBound - lowerBound;
    const taxableInBand =
      annualTaxableIncome > lowerBound
        ? roundRupees(Math.min(annualTaxableIncome - lowerBound, bandWidth))
        : 0;

    const waivedBySsf =
      Boolean(slab.isSocialSecurityTax) && input.isSsfContributor;
    const appliedRate = waivedBySsf ? 0 : slab.rate;
    const tax = roundRupees(taxableInBand * appliedRate);

    slabBreakdown.push({
      from: lowerBound,
      to: upperBound,
      rate: slab.rate,
      appliedRate,
      taxableAmount: taxableInBand,
      tax,
      waivedBySsf,
    });

    grossAnnualTax = roundRupees(grossAnnualTax + tax);
    if (taxableInBand > 0) {
      marginalTaxRate = appliedRate;
    }

    if (upperBound === null) {
      break;
    }
    lowerBound = upperBound;
  }

  const femaleRebateAmount = input.isFemaleEmployee
    ? roundRupees(grossAnnualTax * deductions.femaleRebateRate)
    : 0;
  const medicalTaxCredit = clampDeduction(
    normalizeNonNegativeAmount(input.medicalExpenses) *
      deductions.medicalCreditRate,
    deductions.medicalCreditCap,
  );

  const netAnnualTax = roundRupees(
    Math.max(0, grossAnnualTax - femaleRebateAmount - medicalTaxCredit),
  );
  const netMonthlyTax = roundRupees(netAnnualTax / 12);
  const annualTakeHomeAfterTax = roundRupees(
    Math.max(0, annualGrossIncome - netAnnualTax),
  );
  const monthlyTakeHomeAfterTax = roundRupees(annualTakeHomeAfterTax / 12);
  const effectiveTaxRate =
    annualGrossIncome > 0 ? netAnnualTax / annualGrossIncome : 0;

  return {
    annualGrossIncome,
    retirementAllowance,
    retirementMaxCap,
    lifeInsuranceAllowance,
    healthInsuranceAllowance,
    buildingInsuranceAllowance,
    remoteAreaAllowance,
    pensionAllowance,
    pensionMaxCap,
    donationAllowance,
    donationMaxCap,
    totalDeductions,
    annualTaxableIncome,
    slabBreakdown,
    grossAnnualTax,
    femaleRebateAmount,
    medicalTaxCredit,
    netAnnualTax,
    netMonthlyTax,
    annualTakeHomeAfterTax,
    monthlyTakeHomeAfterTax,
    effectiveTaxRate,
    marginalTaxRate,
  };
}
