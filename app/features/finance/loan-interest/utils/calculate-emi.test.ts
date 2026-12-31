import { describe, expect, it } from "vitest";

import { calculateEmi } from "./calculate-emi";

describe("calculateEmi", () => {
  it("computes reducing-balance EMI and closes the balance at exactly 0", () => {
    const result = calculateEmi({
      principal: 1_000_000,
      annualRatePercent: 10.5,
      tenureValue: 10,
      tenureUnit: "years",
    });

    expect(result.totalMonths).toBe(120);
    expect(result.monthlyEmi).toBe(13_493.5);
    expect(result.monthlySchedule).toHaveLength(120);
    expect(result.yearlySchedule).toHaveLength(10);
    expect(result.monthlySchedule.at(-1)?.endingBalance).toBe(0);
    expect(result.yearlySchedule.at(-1)?.endingBalance).toBe(0);

    const sumPrincipal = result.yearlySchedule.reduce(
      (sum, row) => sum + row.principalPaid,
      0,
    );
    expect(Math.round(sumPrincipal * 100) / 100).toBe(1_000_000);
    expect(result.totalPayment).toBeCloseTo(
      result.principal + result.totalInterest,
      2,
    );
    expect(
      result.principalSharePercent + result.interestSharePercent,
    ).toBeCloseTo(100, 2);
  });

  it("handles 0% interest loans with equal principal installments", () => {
    const result = calculateEmi({
      principal: 10_000,
      annualRatePercent: 0,
      tenureValue: 3,
      tenureUnit: "months",
    });

    expect(result.monthlyEmi).toBe(3_333.33);
    expect(result.totalInterest).toBe(0);
    expect(result.totalPayment).toBe(10_000);
    expect(result.principalSharePercent).toBe(100);
    expect(result.interestSharePercent).toBe(0);
    expect(result.monthlySchedule.map((row) => row.principalPaid)).toEqual([
      3_333.33, 3_333.33, 3_333.34,
    ]);
    expect(result.monthlySchedule.at(-1)?.endingBalance).toBe(0);
  });

  it("returns empty schedules when principal or tenure is zero or negative", () => {
    const zeroPrincipal = calculateEmi({
      principal: 0,
      annualRatePercent: 10,
      tenureValue: 5,
      tenureUnit: "years",
    });
    expect(zeroPrincipal.monthlyEmi).toBe(0);
    expect(zeroPrincipal.monthlySchedule).toEqual([]);
    expect(zeroPrincipal.yearlySchedule).toEqual([]);

    const negativeTenure = calculateEmi({
      principal: 500_000,
      annualRatePercent: 10,
      tenureValue: -2,
      tenureUnit: "years",
    });
    expect(negativeTenure.totalMonths).toBe(0);
    expect(negativeTenure.monthlySchedule).toEqual([]);
  });

  it("caps excessive tenure at 50 years (600 months)", () => {
    const result = calculateEmi({
      principal: 1_000_000,
      annualRatePercent: 8,
      tenureValue: 100,
      tenureUnit: "years",
    });
    expect(result.totalMonths).toBe(600);
    expect(result.monthlySchedule).toHaveLength(600);
    expect(result.yearlySchedule).toHaveLength(50);
  });
});
