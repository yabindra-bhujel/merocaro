import { useMemo, useState } from "react";

import {
  formatAmount,
  formatAmountInput,
  parseAmountInput,
  readSavedNumberFormat,
  roundRupees,
  type CurrencyNumberFormat,
} from "../../utils/currency";
import type { PayFrequency, RemoteAreaCategory } from "../types";
import { calculateSalaryTax } from "../utils/calculate-salary-tax";

const DEFAULT_MONTHLY_SALARY = 100_000;

export interface SalaryTaxFormState {
  frequency: PayFrequency;
  salaryRaw: string;
  bonusRaw: string;
  retirementRaw: string;
  lifeInsuranceRaw: string;
  healthInsuranceRaw: string;
  buildingInsuranceRaw: string;
  donationRaw: string;
  remoteAreaCategory: RemoteAreaCategory;
  pensionRaw: string;
  medicalExpensesRaw: string;
  isDisabled: boolean;
  isSsfContributor: boolean;
  isFemaleEmployee: boolean;
}

const AMOUNT_FIELD_KEYS = new Set<keyof SalaryTaxFormState>([
  "salaryRaw",
  "bonusRaw",
  "retirementRaw",
  "lifeInsuranceRaw",
  "healthInsuranceRaw",
  "buildingInsuranceRaw",
  "donationRaw",
  "pensionRaw",
  "medicalExpensesRaw",
]);

function createDefaultForm(
  numberFormat: CurrencyNumberFormat,
): SalaryTaxFormState {
  return {
    frequency: "monthly",
    salaryRaw: formatAmount(DEFAULT_MONTHLY_SALARY, numberFormat),
    bonusRaw: "",
    retirementRaw: "",
    lifeInsuranceRaw: "",
    healthInsuranceRaw: "",
    buildingInsuranceRaw: "",
    donationRaw: "",
    remoteAreaCategory: "none",
    pensionRaw: "",
    medicalExpensesRaw: "",
    isDisabled: false,
    isSsfContributor: false,
    isFemaleEmployee: false,
  };
}

function parseField(raw: string): number {
  return parseAmountInput(raw) ?? 0;
}

/**
 * Manages Salary & Tax form state, frequency conversion, dirty tracking, and
 * memoized tax calculation so the view stays focused on layout.
 */
export function useSalaryTax() {
  const [numberFormat] = useState(() => readSavedNumberFormat());
  const defaultForm = createDefaultForm(numberFormat);
  const [form, setForm] = useState<SalaryTaxFormState>(defaultForm);

  const isDirty = (Object.keys(defaultForm) as (keyof SalaryTaxFormState)[]).some(
    (key) => form[key] !== defaultForm[key],
  );

  function updateField<K extends keyof SalaryTaxFormState>(
    key: K,
    value: SalaryTaxFormState[K],
  ) {
    const nextValue = AMOUNT_FIELD_KEYS.has(key)
      ? (formatAmountInput(
          value as string,
          numberFormat,
        ) as SalaryTaxFormState[K])
      : value;
    setForm((prev) => ({ ...prev, [key]: nextValue }));
  }

  function setFrequency(next: PayFrequency) {
    setForm((prev) => {
      if (prev.frequency === next) {
        return prev;
      }
      const parsed = parseAmountInput(prev.salaryRaw);
      const nextSalaryRaw =
        parsed !== null && parsed > 0
          ? formatAmount(
              next === "annual"
                ? roundRupees(parsed * 12)
                : roundRupees(parsed / 12),
              numberFormat,
            )
          : prev.salaryRaw;

      return { ...prev, frequency: next, salaryRaw: nextSalaryRaw };
    });
  }

  function reset() {
    setForm(defaultForm);
  }

  const result = useMemo(
    () =>
      calculateSalaryTax({
        frequency: form.frequency,
        salaryAmount: parseField(form.salaryRaw),
        annualBonus: parseField(form.bonusRaw),
        retirementContribution: parseField(form.retirementRaw),
        lifeInsurance: parseField(form.lifeInsuranceRaw),
        healthInsurance: parseField(form.healthInsuranceRaw),
        buildingInsurance: parseField(form.buildingInsuranceRaw),
        donation: parseField(form.donationRaw),
        remoteAreaCategory: form.remoteAreaCategory,
        pensionIncome: parseField(form.pensionRaw),
        medicalExpenses: parseField(form.medicalExpensesRaw),
        isDisabled: form.isDisabled,
        isSsfContributor: form.isSsfContributor,
        isFemaleEmployee: form.isFemaleEmployee,
      }),
    [form],
  );

  return {
    numberFormat,
    form,
    isDirty,
    result,
    updateField,
    setFrequency,
    reset,
  };
}
