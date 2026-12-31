import {
  normalizeNonNegativeAmount,
  roundRupees,
} from "../../utils/currency";
import {
  CUSTOM_TDS_CATEGORY_ID,
  getTdsCategory,
  VAT_TDS_RULES,
} from "../data/tds-rates";
import type { VatTdsInput, VatTdsResult } from "../types";

function resolveTdsRate(input: VatTdsInput): { rate: number; isFinal: boolean } {
  if (input.tdsCategoryId === CUSTOM_TDS_CATEGORY_ID) {
    const clampedPercent = Math.min(
      100,
      normalizeNonNegativeAmount(input.customTdsRatePercent),
    );
    return { rate: clampedPercent / 100, isFinal: false };
  }

  const category = getTdsCategory(input.tdsCategoryId);
  return {
    rate: category?.rate ?? 0,
    isFinal: category?.isFinal ?? false,
  };
}

/**
 * Calculates Nepal VAT (13%) and withholding TDS amounts.
 *
 * Invariants:
 * - When extracting VAT from an inclusive total, `vatAmount` is computed as
 *   `invoiceTotal - baseAmount` so `baseAmount + vatAmount === invoiceTotal`
 *   without rounding drift.
 * - TDS is always withheld on the pre-VAT `baseAmount`, never on the
 *   VAT-inclusive `invoiceTotal`.
 */
export function calculateVatTds(input: VatTdsInput): VatTdsResult {
  const { vatRate } = VAT_TDS_RULES;
  const amount = normalizeNonNegativeAmount(input.amount);
  const { rate: tdsRate, isFinal: tdsIsFinal } = resolveTdsRate(input);

  let baseAmount = amount;
  let vatAmount = 0;
  let invoiceTotal = amount;

  if (input.vatMode === "add") {
    vatAmount = roundRupees(baseAmount * vatRate);
    invoiceTotal = roundRupees(baseAmount + vatAmount);
  } else if (input.vatMode === "extract") {
    invoiceTotal = amount;
    baseAmount = roundRupees(invoiceTotal / (1 + vatRate));
    vatAmount = roundRupees(invoiceTotal - baseAmount);
  }

  const tdsAmount = roundRupees(baseAmount * tdsRate);
  const netPayable = roundRupees(Math.max(0, invoiceTotal - tdsAmount));

  return {
    vatRate: input.vatMode === "none" ? 0 : vatRate,
    baseAmount,
    vatAmount,
    invoiceTotal,
    tdsRate,
    tdsIsFinal,
    tdsAmount,
    netPayable,
  };
}
