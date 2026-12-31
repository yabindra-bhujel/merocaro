import { describe, expect, it } from "vitest";

import type { SalaryTaxInput } from "../types";
import { calculateSalaryTax } from "./calculate-salary-tax";

function baseInput(overrides: Partial<SalaryTaxInput> = {}): SalaryTaxInput {
  return {
    frequency: "annual",
    salaryAmount: 0,
    annualBonus: 0,
    retirementContribution: 0,
    lifeInsurance: 0,
    healthInsurance: 0,
    buildingInsurance: 0,
    donation: 0,
    remoteAreaCategory: "none",
    pensionIncome: 0,
    medicalExpenses: 0,
    isDisabled: false,
    isSsfContributor: false,
    isFemaleEmployee: false,
    ...overrides,
  };
}

describe("calculateSalaryTax", () => {
  it("handles zero income safely", () => {
    const result = calculateSalaryTax(baseInput({ salaryAmount: 0 }));
    expect(result.annualGrossIncome).toBe(0);
    expect(result.annualTaxableIncome).toBe(0);
    expect(result.netAnnualTax).toBe(0);
    expect(result.effectiveTaxRate).toBe(0);
    expect(result.marginalTaxRate).toBe(0);
  });

  it.each([
    [1_000_000, 10_000, 0.01],
    [1_500_000, 60_000, 0.1],
    [2_500_000, 260_000, 0.2],
    [4_000_000, 665_000, 0.27],
    [5_000_000, 955_000, 0.29],
  ])(
    "computes exact tax for taxable income %i",
    (salaryAmount, expectedTax, expectedMarginalRate) => {
      const result = calculateSalaryTax(baseInput({ salaryAmount }));
      expect(result.netAnnualTax).toBe(expectedTax);
      expect(result.marginalTaxRate).toBe(expectedMarginalRate);
    },
  );

  it("exempts the 1% Social Security Tax slab for SSF contributors", () => {
    const lowIncome = calculateSalaryTax(
      baseInput({ salaryAmount: 900_000, isSsfContributor: true }),
    );
    expect(lowIncome.netAnnualTax).toBe(0);
    expect(lowIncome.marginalTaxRate).toBe(0);
    expect(lowIncome.slabBreakdown[0].waivedBySsf).toBe(true);

    const highIncome = calculateSalaryTax(
      baseInput({ salaryAmount: 5_000_000, isSsfContributor: true }),
    );
    expect(highIncome.netAnnualTax).toBe(945_000);
    expect(highIncome.marginalTaxRate).toBe(0.29);
  });

  it("applies the 10% female rebate and medical tax credit (15%, max 1,500)", () => {
    const result = calculateSalaryTax(
      baseInput({
        salaryAmount: 5_000_000,
        isFemaleEmployee: true,
        medicalExpenses: 20_000,
      }),
    );
    expect(result.grossAnnualTax).toBe(955_000);
    expect(result.femaleRebateAmount).toBe(95_500);
    expect(result.medicalTaxCredit).toBe(1_500);
    expect(result.netAnnualTax).toBe(858_000);

    const partialMedical = calculateSalaryTax(
      baseInput({ salaryAmount: 1_000_000, medicalExpenses: 5_000 }),
    );
    expect(partialMedical.medicalTaxCredit).toBe(750);
    expect(partialMedical.netAnnualTax).toBe(9_250);
  });

  it("caps retirement contribution at the lowest of actual, 1/3 gross, or NPR 5,00,000", () => {
    const actualBound = calculateSalaryTax(
      baseInput({ salaryAmount: 2_000_000, retirementContribution: 120_000 }),
    );
    expect(actualBound.retirementAllowance).toBe(120_000);

    const fractionBound = calculateSalaryTax(
      baseInput({ salaryAmount: 900_000, retirementContribution: 400_000 }),
    );
    expect(fractionBound.retirementMaxCap).toBe(300_000);
    expect(fractionBound.retirementAllowance).toBe(300_000);

    const capBound = calculateSalaryTax(
      baseInput({ salaryAmount: 3_000_000, retirementContribution: 800_000 }),
    );
    expect(capBound.retirementMaxCap).toBe(500_000);
    expect(capBound.retirementAllowance).toBe(500_000);
  });

  it("caps life, health, and house insurance deductions", () => {
    const result = calculateSalaryTax(
      baseInput({
        salaryAmount: 1_600_000,
        lifeInsurance: 75_000,
        healthInsurance: 35_000,
        buildingInsurance: 18_000,
      }),
    );
    expect(result.lifeInsuranceAllowance).toBe(40_000);
    expect(result.healthInsuranceAllowance).toBe(20_000);
    expect(result.buildingInsuranceAllowance).toBe(10_000);
    expect(result.totalDeductions).toBe(70_000);
    expect(result.annualTaxableIncome).toBe(1_530_000);
  });

  it("applies remote area deduction and section 12 donation cap (5% of adjusted income, max 100k)", () => {
    // 1,200,000 - 50,000 (Category A) = 1,150,000 adjusted => 5% = 57,500 cap
    const fractionBound = calculateSalaryTax(
      baseInput({
        salaryAmount: 1_200_000,
        remoteAreaCategory: "A",
        donation: 80_000,
      }),
    );
    expect(fractionBound.remoteAreaAllowance).toBe(50_000);
    expect(fractionBound.donationMaxCap).toBe(57_500);
    expect(fractionBound.donationAllowance).toBe(57_500);
    expect(fractionBound.annualTaxableIncome).toBe(1_092_500);

    // High income hits absolute NPR 100,000 donation cap
    const absBound = calculateSalaryTax(
      baseInput({ salaryAmount: 3_000_000, donation: 150_000 }),
    );
    expect(absBound.donationMaxCap).toBe(100_000);
    expect(absBound.donationAllowance).toBe(100_000);
  });

  it("expands the first slab by 50% for disability and scales pension cap", () => {
    const result = calculateSalaryTax(
      baseInput({
        salaryAmount: 2_000_000,
        isDisabled: true,
        pensionIncome: 400_000,
      }),
    );
    // First slab becomes 1,500,000 => pension cap = 25% = 375,000
    expect(result.slabBreakdown[0].to).toBe(1_500_000);
    expect(result.slabBreakdown[1].from).toBe(1_500_000);
    expect(result.slabBreakdown[1].to).toBe(2_000_000);
    expect(result.pensionMaxCap).toBe(375_000);
    expect(result.pensionAllowance).toBe(375_000);
    // Taxable = 1,625,000 => 1,500,000 @ 1% (15,000) + 125,000 @ 10% (12,500) = 27,500
    expect(result.netAnnualTax).toBe(27_500);
  });

  it("multiplies monthly salary by 12 and adds annual bonus", () => {
    const result = calculateSalaryTax(
      baseInput({
        frequency: "monthly",
        salaryAmount: 100_000,
        annualBonus: 100_000,
      }),
    );
    expect(result.annualGrossIncome).toBe(1_300_000);
    expect(result.netAnnualTax).toBe(40_000);
    expect(result.netMonthlyTax).toBe(3_333.33);
    expect(result.monthlyTakeHomeAfterTax).toBe(105_000);
  });
});
