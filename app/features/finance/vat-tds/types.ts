export type VatMode = "add" | "extract" | "none";

export interface TdsRateCategory {
  id: string;
  label: string;
  rate: number;
  isFinal: boolean;
  note: string;
  /** Optional VAT mode applied automatically when selecting strictly non-VAT categories. */
  defaultVatMode?: VatMode;
  /** Optional pre-VAT threshold (NPR) below which TDS may not apply. */
  minThreshold?: number;
}

export interface VatTdsRulesConfig {
  vatRate: number;
  categories: readonly TdsRateCategory[];
}

export interface VatTdsInput {
  vatMode: VatMode;
  amount: number;
  tdsCategoryId: string;
  customTdsRatePercent: number;
}

export interface VatTdsResult {
  vatRate: number;
  baseAmount: number;
  vatAmount: number;
  invoiceTotal: number;
  tdsRate: number;
  tdsIsFinal: boolean;
  tdsAmount: number;
  netPayable: number;
}
