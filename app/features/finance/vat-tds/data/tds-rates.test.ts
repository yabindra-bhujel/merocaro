import { describe, expect, it } from "vitest";

import {
  CUSTOM_TDS_CATEGORY_ID,
  DEFAULT_TDS_CATEGORY_ID,
  getTdsCategory,
  VAT_TDS_RULES,
} from "./tds-rates";

describe("tds-rates JSON", () => {
  it("defines valid 13% VAT rate and unique TDS categories", () => {
    expect(VAT_TDS_RULES.vatRate).toBe(0.13);

    const ids = VAT_TDS_RULES.categories.map((category) => category.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).not.toContain(CUSTOM_TDS_CATEGORY_ID);
    expect(getTdsCategory(DEFAULT_TDS_CATEGORY_ID)).toBeDefined();

    for (const category of VAT_TDS_RULES.categories) {
      expect(category.label.trim().length).toBeGreaterThan(0);
      expect(category.rate).toBeGreaterThanOrEqual(0);
      expect(category.rate).toBeLessThanOrEqual(1);
      if (category.defaultVatMode !== undefined) {
        expect(["add", "extract", "none"]).toContain(category.defaultVatMode);
      }
    }
  });
});
