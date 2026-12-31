import { describe, expect, it } from "vitest";

import { TAX_RULES } from "./tax-rules";

describe("tax-rules JSON", () => {
  it("defines strictly ascending slabs ending with an unbounded bracket", () => {
    expect(TAX_RULES.slabs.length).toBeGreaterThanOrEqual(2);
    expect(TAX_RULES.slabs.at(-1)?.upTo).toBeNull();

    let prev = 0;
    for (const slab of TAX_RULES.slabs) {
      expect(slab.rate).toBeGreaterThanOrEqual(0);
      expect(slab.rate).toBeLessThan(1);
      if (slab.upTo !== null) {
        expect(slab.upTo).toBeGreaterThan(prev);
        prev = slab.upTo;
      }
    }

    const { deductions } = TAX_RULES;
    expect(deductions.retirementCap).toBeGreaterThan(0);
    expect(deductions.retirementIncomeFraction).toBeGreaterThan(0);
    expect(deductions.lifeInsuranceCap).toBe(40_000);
    expect(deductions.healthInsuranceCap).toBe(20_000);
    expect(deductions.buildingInsuranceCap).toBe(10_000);
    expect(deductions.donationCap).toBe(100_000);
    expect(deductions.donationIncomeFraction).toBe(0.05);
    expect(deductions.remoteAreaDeductions).toEqual({
      none: 0,
      A: 50_000,
      B: 40_000,
      C: 30_000,
      D: 20_000,
      E: 10_000,
    });
    expect(deductions.disabilityFirstSlabMultiplier).toBe(1.5);
    expect(deductions.pensionFirstSlabFraction).toBe(0.25);
    expect(deductions.medicalCreditRate).toBe(0.15);
    expect(deductions.medicalCreditCap).toBe(1_500);
    expect(deductions.femaleRebateRate).toBe(0.1);
  });
});
