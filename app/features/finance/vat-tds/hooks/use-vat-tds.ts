import { useMemo, useState } from "react";

import {
  formatAmount,
  formatAmountInput,
  parseAmountInput,
  readSavedNumberFormat,
  type CurrencyNumberFormat,
} from "../../utils/currency";
import {
  DEFAULT_TDS_CATEGORY_ID,
  getTdsCategory,
} from "../data/tds-rates";
import type { VatMode } from "../types";
import { calculateVatTds } from "../utils/calculate-vat-tds";

const DEFAULT_AMOUNT = 100_000;

export interface VatTdsFormState {
  vatMode: VatMode;
  amountRaw: string;
  tdsCategoryId: string;
  customTdsRateRaw: string;
}

function createDefaultForm(
  numberFormat: CurrencyNumberFormat,
): VatTdsFormState {
  return {
    vatMode: "add",
    amountRaw: formatAmount(DEFAULT_AMOUNT, numberFormat),
    tdsCategoryId: DEFAULT_TDS_CATEGORY_ID,
    customTdsRateRaw: "",
  };
}

function parseField(raw: string): number {
  return parseAmountInput(raw) ?? 0;
}

/**
 * Manages VAT & TDS form state, dirty tracking, and memoized calculation so
 * `VatTdsView` stays focused on presentation.
 */
export function useVatTds() {
  const [numberFormat] = useState(() => readSavedNumberFormat());
  const defaultForm = createDefaultForm(numberFormat);
  const [form, setForm] = useState<VatTdsFormState>(defaultForm);

  const isDirty = (Object.keys(defaultForm) as (keyof VatTdsFormState)[]).some(
    (key) => form[key] !== defaultForm[key],
  );

  function updateField<K extends keyof VatTdsFormState>(
    key: K,
    value: VatTdsFormState[K],
  ) {
    const nextValue =
      key === "amountRaw"
        ? (formatAmountInput(
            value as string,
            numberFormat,
          ) as VatTdsFormState[K])
        : value;
    setForm((prev) => ({ ...prev, [key]: nextValue }));
  }

  function selectTdsCategory(categoryId: string) {
    const category = getTdsCategory(categoryId);
    setForm((prev) => ({
      ...prev,
      tdsCategoryId: categoryId,
      vatMode: category?.defaultVatMode ?? prev.vatMode,
    }));
  }

  function reset() {
    setForm(defaultForm);
  }

  const result = useMemo(
    () =>
      calculateVatTds({
        vatMode: form.vatMode,
        amount: parseField(form.amountRaw),
        tdsCategoryId: form.tdsCategoryId,
        customTdsRatePercent: parseField(form.customTdsRateRaw),
      }),
    [form],
  );

  return {
    numberFormat,
    form,
    isDirty,
    result,
    updateField,
    selectTdsCategory,
    reset,
  };
}
