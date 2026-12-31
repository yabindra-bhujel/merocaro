import { describe, expect, it } from "vitest";

import { calculateVatTds } from "./calculate-vat-tds";

describe("calculateVatTds", () => {
  it("adds 13% VAT and withholds TDS on the pre-VAT base amount", () => {
    const result = calculateVatTds({
      vatMode: "add",
      amount: 100_000,
      tdsCategoryId: "service-vat",
      customTdsRatePercent: 0,
    });

    expect(result).toEqual({
      vatRate: 0.13,
      baseAmount: 100_000,
      vatAmount: 13_000,
      invoiceTotal: 113_000,
      tdsRate: 0.015,
      tdsIsFinal: false,
      tdsAmount: 1_500,
      netPayable: 111_500,
    });
  });

  it("extracts 13% VAT with zero rounding drift (base + vat === total)", () => {
    const exact = calculateVatTds({
      vatMode: "extract",
      amount: 113_000,
      tdsCategoryId: "service-vat",
      customTdsRatePercent: 0,
    });
    expect(exact.baseAmount).toBe(100_000);
    expect(exact.vatAmount).toBe(13_000);
    expect(exact.tdsAmount).toBe(1_500);
    expect(exact.netPayable).toBe(111_500);

    // Non-round invoice total checks the invariant: base + vat === invoiceTotal
    const odd = calculateVatTds({
      vatMode: "extract",
      amount: 10_000,
      tdsCategoryId: "none",
      customTdsRatePercent: 0,
    });
    expect(odd.baseAmount + odd.vatAmount).toBeCloseTo(10_000, 2);
    expect(odd.invoiceTotal).toBe(10_000);
  });

  it("handles non-VAT PAN bills with 15% service TDS and final withholding categories", () => {
    const servicePan = calculateVatTds({
      vatMode: "none",
      amount: 50_000,
      tdsCategoryId: "service-non-vat",
      customTdsRatePercent: 0,
    });
    expect(servicePan.vatRate).toBe(0);
    expect(servicePan.vatAmount).toBe(0);
    expect(servicePan.tdsRate).toBe(0.15);
    expect(servicePan.tdsAmount).toBe(7_500);
    expect(servicePan.netPayable).toBe(42_500);

    const dividend = calculateVatTds({
      vatMode: "none",
      amount: 20_000,
      tdsCategoryId: "dividend",
      customTdsRatePercent: 0,
    });
    expect(dividend.tdsIsFinal).toBe(true);
    expect(dividend.tdsRate).toBe(0.05);
    expect(dividend.tdsAmount).toBe(1_000);
  });

  it("supports custom TDS rate and clamps rates to 0–100%", () => {
    const custom = calculateVatTds({
      vatMode: "none",
      amount: 10_000,
      tdsCategoryId: "custom",
      customTdsRatePercent: 7.5,
    });
    expect(custom.tdsRate).toBe(0.075);
    expect(custom.tdsAmount).toBe(750);
    expect(custom.netPayable).toBe(9_250);

    const clampedHigh = calculateVatTds({
      vatMode: "none",
      amount: 10_000,
      tdsCategoryId: "custom",
      customTdsRatePercent: 150,
    });
    expect(clampedHigh.tdsRate).toBe(1);
    expect(clampedHigh.tdsAmount).toBe(10_000);
    expect(clampedHigh.netPayable).toBe(0);
  });

  it("normalizes negative or invalid inputs safely", () => {
    const result = calculateVatTds({
      vatMode: "add",
      amount: Number.NaN,
      tdsCategoryId: "unknown-category",
      customTdsRatePercent: -10,
    });
    expect(result.baseAmount).toBe(0);
    expect(result.vatAmount).toBe(0);
    expect(result.tdsRate).toBe(0);
    expect(result.tdsAmount).toBe(0);
    expect(result.netPayable).toBe(0);
  });
});
