import { describe, expect, it } from "vitest";

import {
  calculateInterest,
  diffAdDays,
  durationToYears,
} from "./calculate-interest";

describe("calculateInterest", () => {
  it("computes simple interest for annual and Nepal monthly per-100 (Byaj) rates", () => {
    const annual = calculateInterest({
      principal: 100_000,
      rateValue: 12,
      rateUnit: "annual_percent",
      method: "simple",
      compoundFrequency: "yearly",
      totalYears: 2,
    });
    expect(annual.annualRatePercent).toBe(12);
    expect(annual.monthlyRatePer100).toBe(1);
    expect(annual.interestAmount).toBe(24_000);
    expect(annual.totalAmount).toBe(124_000);
    expect(annual.schedule).toHaveLength(2);
    expect(annual.schedule[0].closingBalance).toBe(112_000);
    expect(annual.schedule[1].closingBalance).toBe(124_000);

    // Rs. 2 per 100 per month = 24% per annum
    const byaj = calculateInterest({
      principal: 100_000,
      rateValue: 2,
      rateUnit: "monthly_per_100",
      method: "simple",
      compoundFrequency: "yearly",
      totalYears: 1,
    });
    expect(byaj.annualRatePercent).toBe(24);
    expect(byaj.monthlyRatePer100).toBe(2);
    expect(byaj.interestAmount).toBe(24_000);
    expect(byaj.totalAmount).toBe(124_000);
  });

  it("computes compound interest across frequencies and fractional years", () => {
    const yearly = calculateInterest({
      principal: 100_000,
      rateValue: 10,
      rateUnit: "annual_percent",
      method: "compound",
      compoundFrequency: "yearly",
      totalYears: 2,
    });
    expect(yearly.totalAmount).toBe(121_000);
    expect(yearly.interestAmount).toBe(21_000);

    const monthly = calculateInterest({
      principal: 100_000,
      rateValue: 12,
      rateUnit: "annual_percent",
      method: "compound",
      compoundFrequency: "monthly",
      totalYears: 1,
    });
    expect(monthly.totalAmount).toBe(112_682.5);
    expect(monthly.interestAmount).toBe(12_682.5);

    const partial = calculateInterest({
      principal: 100_000,
      rateValue: 10,
      rateUnit: "annual_percent",
      method: "simple",
      compoundFrequency: "yearly",
      totalYears: 1.5,
    });
    expect(partial.schedule).toHaveLength(2);
    expect(partial.schedule.at(-1)?.closingBalance).toBe(115_000);
  });

  it("handles duration conversion, UTC day differences, and zero/invalid bounds", () => {
    expect(durationToYears(1, 6, 0)).toBeCloseTo(1.5, 6);
    expect(durationToYears(0, 0, 365)).toBeCloseTo(1, 6);

    expect(diffAdDays("2026-01-01", "2026-01-11")).toBe(10);
    expect(diffAdDays("2026-01-11", "2026-01-01")).toBe(-10);
    expect(diffAdDays("2026-02-30", "2026-03-01")).toBeNull();

    const zero = calculateInterest({
      principal: 0,
      rateValue: 12,
      rateUnit: "annual_percent",
      method: "simple",
      compoundFrequency: "yearly",
      totalYears: 2,
    });
    expect(zero.interestAmount).toBe(0);
    expect(zero.schedule).toEqual([]);
  });
});
