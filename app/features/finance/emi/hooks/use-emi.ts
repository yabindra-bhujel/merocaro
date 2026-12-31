import { useMemo, useState } from "react";

import {
  formatAmount,
  formatAmountInput,
  parseAmountInput,
  readSavedNumberFormat,
  roundRupees,
  type CurrencyNumberFormat,
} from "../../utils/currency";
import type { ScheduleView, TenureUnit } from "../types";
import { calculateEmi } from "../utils/calculate-emi";

const DEFAULT_PRINCIPAL = 1_000_000;
const DEFAULT_RATE = "10.5";
const DEFAULT_TENURE_YEARS = "10";

export interface EmiFormState {
  principalRaw: string;
  rateRaw: string;
  tenureRaw: string;
  tenureUnit: TenureUnit;
}

function createDefaultForm(numberFormat: CurrencyNumberFormat): EmiFormState {
  return {
    principalRaw: formatAmount(DEFAULT_PRINCIPAL, numberFormat),
    rateRaw: DEFAULT_RATE,
    tenureRaw: DEFAULT_TENURE_YEARS,
    tenureUnit: "years",
  };
}

function parseField(raw: string): number {
  return parseAmountInput(raw) ?? 0;
}

/**
 * Manages Loan / EMI form state, tenure unit conversion, dirty tracking, and
 * memoized amortization calculations.
 */
export function useEmi() {
  const [numberFormat] = useState(() => readSavedNumberFormat());
  const defaultForm = createDefaultForm(numberFormat);
  const [form, setForm] = useState<EmiFormState>(defaultForm);
  const [scheduleView, setScheduleView] = useState<ScheduleView>("yearly");

  const isDirty = (Object.keys(defaultForm) as (keyof EmiFormState)[]).some(
    (key) => form[key] !== defaultForm[key],
  );

  function updateField<K extends keyof EmiFormState>(
    key: K,
    value: EmiFormState[K],
  ) {
    const nextValue =
      key === "principalRaw"
        ? (formatAmountInput(value as string, numberFormat) as EmiFormState[K])
        : value;
    setForm((prev) => ({ ...prev, [key]: nextValue }));
  }

  function setTenureUnit(next: TenureUnit) {
    setForm((prev) => {
      if (prev.tenureUnit === next) {
        return prev;
      }
      const parsed = parseAmountInput(prev.tenureRaw);
      const nextTenureRaw =
        parsed !== null && parsed > 0
          ? String(
              next === "months"
                ? Math.round(parsed * 12)
                : roundRupees(parsed / 12),
            )
          : prev.tenureRaw;
      return { ...prev, tenureUnit: next, tenureRaw: nextTenureRaw };
    });
  }

  function reset() {
    setForm(defaultForm);
  }

  const result = useMemo(
    () =>
      calculateEmi({
        principal: parseField(form.principalRaw),
        annualRatePercent: parseField(form.rateRaw),
        tenureValue: parseField(form.tenureRaw),
        tenureUnit: form.tenureUnit,
      }),
    [form],
  );

  return {
    numberFormat,
    form,
    scheduleView,
    setScheduleView,
    isDirty,
    result,
    updateField,
    setTenureUnit,
    reset,
  };
}
