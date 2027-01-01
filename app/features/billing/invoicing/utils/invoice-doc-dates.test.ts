import { describe, expect, it } from "vitest";

import { addDaysToIsoDate, suggestDefaultDueDate } from "./invoice-doc-dates";

describe("addDaysToIsoDate", () => {
  it("adds days within the same month", () => {
    expect(addDaysToIsoDate("2026-12-20", 10)).toBe("2026-12-30");
  });

  it("rolls into the next month and year", () => {
    expect(addDaysToIsoDate("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("returns empty for invalid input", () => {
    expect(addDaysToIsoDate("", 15)).toBe("");
    expect(addDaysToIsoDate("not-a-date", 15)).toBe("");
  });
});

describe("suggestDefaultDueDate", () => {
  it("uses type-specific offsets from issue date", () => {
    expect(suggestDefaultDueDate("invoice", "2026-12-31")).toBe("2027-01-15");
    expect(suggestDefaultDueDate("quotation", "2026-12-31")).toBe("2027-01-30");
    expect(suggestDefaultDueDate("proforma", "2026-01-15")).toBe("2026-02-14");
  });
});
