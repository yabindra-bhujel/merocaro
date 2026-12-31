import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { NUMBER_FORMAT_STORAGE_KEY } from "../../utils/currency";
import { useSalaryTax } from "./use-salary-tax";

describe("useSalaryTax", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("initializes with saved number format and clean default state", () => {
    window.localStorage.setItem(NUMBER_FORMAT_STORAGE_KEY, "intl");
    const { result } = renderHook(() => useSalaryTax());

    expect(result.current.numberFormat).toBe("intl");
    expect(result.current.form.frequency).toBe("monthly");
    expect(result.current.form.salaryRaw).toBe("100,000");
    expect(result.current.isDirty).toBe(false);
    expect(result.current.result.annualGrossIncome).toBe(1_200_000);
    expect(result.current.result.netAnnualTax).toBe(30_000);
  });

  it("converts salary when toggling Monthly and Annual without touching invalid or empty values", () => {
    const { result } = renderHook(() => useSalaryTax());

    act(() => {
      result.current.setFrequency("annual");
    });
    expect(result.current.form.frequency).toBe("annual");
    expect(result.current.form.salaryRaw).toBe("12,00,000");
    expect(result.current.result.netAnnualTax).toBe(30_000);
    expect(result.current.isDirty).toBe(true);

    // Calling with the current frequency is a no-op.
    act(() => {
      result.current.setFrequency("annual");
    });
    expect(result.current.form.salaryRaw).toBe("12,00,000");

    act(() => {
      result.current.setFrequency("monthly");
    });
    expect(result.current.form.salaryRaw).toBe("1,00,000");

    // Empty or invalid salary stays untouched on toggle.
    act(() => {
      result.current.updateField("salaryRaw", "invalid");
    });
    act(() => {
      result.current.setFrequency("annual");
    });
    expect(result.current.form.salaryRaw).toBe("invalid");
    expect(result.current.form.frequency).toBe("annual");

    act(() => {
      result.current.updateField("salaryRaw", "");
    });
    act(() => {
      result.current.setFrequency("monthly");
    });
    expect(result.current.form.salaryRaw).toBe("");
  });

  it("updates deductions, exemptions, and resets all fields back to defaults", () => {
    const { result } = renderHook(() => useSalaryTax());

    act(() => {
      result.current.updateField("bonusRaw", "1,00,000");
      result.current.updateField("lifeInsuranceRaw", "40000");
      result.current.updateField("healthInsuranceRaw", "20000");
      result.current.updateField("buildingInsuranceRaw", "10000");
      result.current.updateField("remoteAreaCategory", "A");
      result.current.updateField("medicalExpensesRaw", "10000");
      result.current.updateField("isSsfContributor", true);
      result.current.updateField("isFemaleEmployee", true);
      result.current.updateField("isDisabled", true);
    });

    expect(result.current.isDirty).toBe(true);
    // Gross: 1,300,000; Deductions: 40k + 20k + 10k + 50k = 120,000 => Taxable: 1,180,000
    // Disability expands first slab to 1,500,000 and SSF waives the 1% SST => 0 tax
    expect(result.current.result.annualGrossIncome).toBe(1_300_000);
    expect(result.current.result.totalDeductions).toBe(120_000);
    expect(result.current.result.annualTaxableIncome).toBe(1_180_000);
    expect(result.current.result.netAnnualTax).toBe(0);

    act(() => {
      result.current.reset();
    });

    expect(result.current.isDirty).toBe(false);
    expect(result.current.form.frequency).toBe("monthly");
    expect(result.current.form.salaryRaw).toBe("1,00,000");
    expect(result.current.form.remoteAreaCategory).toBe("none");
    expect(result.current.form.isSsfContributor).toBe(false);
    expect(result.current.form.isFemaleEmployee).toBe(false);
    expect(result.current.form.isDisabled).toBe(false);
    expect(result.current.result.netAnnualTax).toBe(30_000);
  });
});
