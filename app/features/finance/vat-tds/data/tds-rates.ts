import type { TdsRateCategory, VatTdsRulesConfig } from "../types";
import tdsRatesJson from "./tds-rates.json";

export const CUSTOM_TDS_CATEGORY_ID = "custom";
export const DEFAULT_TDS_CATEGORY_ID = "service-vat";

export const VAT_TDS_RULES = tdsRatesJson as VatTdsRulesConfig;

const TDS_CATEGORY_MAP = new Map<string, TdsRateCategory>(
  VAT_TDS_RULES.categories.map((category) => [category.id, category]),
);

export function getTdsCategory(id: string): TdsRateCategory | undefined {
  return TDS_CATEGORY_MAP.get(id);
}
