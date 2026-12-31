import { beforeEach, describe, expect, it } from "vitest";

import {
  formatAmount,
  formatCurrency,
  isInvalidAmountInput,
  normalizeNonNegativeAmount,
  NUMBER_FORMAT_STORAGE_KEY,
  parseAmountInput,
  readSavedNumberFormat,
  roundRupees,
  saveNumberFormat,
} from "./currency";

describe("currency utilities", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("reads and persists number format preference, defaulting to nepal", () => {
    expect(readSavedNumberFormat()).toBe("nepal");

    saveNumberFormat("intl");
    expect(window.localStorage.getItem(NUMBER_FORMAT_STORAGE_KEY)).toBe("intl");
    expect(readSavedNumberFormat()).toBe("intl");

    saveNumberFormat("nepal");
    expect(readSavedNumberFormat()).toBe("nepal");

    window.localStorage.setItem(NUMBER_FORMAT_STORAGE_KEY, "invalid");
    expect(readSavedNumberFormat()).toBe("nepal");
  });

  it("rounds to paisa precision and normalizes invalid or negative amounts", () => {
    expect(roundRupees(12.345)).toBe(12.35);
    expect(roundRupees(0.1 + 0.2)).toBe(0.3);

    expect(normalizeNonNegativeAmount(123.456)).toBe(123.46);
    expect(normalizeNonNegativeAmount(0)).toBe(0);
    expect(normalizeNonNegativeAmount(-50)).toBe(0);
    expect(normalizeNonNegativeAmount(Number.NaN)).toBe(0);
    expect(normalizeNonNegativeAmount(Number.POSITIVE_INFINITY)).toBe(0);
  });

  it("formats Nepal and international amounts and handles non-finite values", () => {
    expect(formatAmount(1250000, "nepal")).toBe("12,50,000");
    expect(formatAmount(1250000, "intl")).toBe("1,250,000");
    expect(formatAmount(Number.NaN, "nepal")).toBe("0");

    expect(formatCurrency(1500, "nepal")).toBe("Rs. 1,500");
    expect(formatCurrency(-1500, "nepal")).toBe("-Rs. 1,500");
    expect(formatCurrency(Number.POSITIVE_INFINITY, "intl")).toBe("Rs. 0");
  });

  it("parses NPR amount strings and flags only non-empty invalid inputs", () => {
    expect(parseAmountInput("Rs. 1,25,000.50")).toBe(125000.5);
    expect(parseAmountInput("NPR 500")).toBe(500);
    expect(parseAmountInput("0")).toBe(0);
    expect(parseAmountInput("")).toBeNull();
    expect(parseAmountInput("-100")).toBeNull();
    expect(parseAmountInput("100+200")).toBeNull();

    expect(isInvalidAmountInput("")).toBe(false);
    expect(isInvalidAmountInput("   ")).toBe(false);
    expect(isInvalidAmountInput("1,00,000")).toBe(false);
    expect(isInvalidAmountInput("Rs. 500")).toBe(false);
    expect(isInvalidAmountInput("abc")).toBe(true);
    expect(isInvalidAmountInput("-50")).toBe(true);
  });
});
