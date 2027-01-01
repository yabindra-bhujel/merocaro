import { describe, expect, it } from "vitest";

import { formatInvoiceAdNoteWhenBs, formatInvoiceDateForCalendar } from "./invoice-preview-format";

describe("formatInvoiceDateForCalendar", () => {
  it("returns em dash for empty dates", () => {
    expect(formatInvoiceDateForCalendar("", "ad")).toBe("—");
  });

  it("returns AD ISO when calendar preference is AD", () => {
    expect(formatInvoiceDateForCalendar("2026-12-01", "ad")).toBe("2026-12-01");
  });

  it("returns BS label when calendar preference is BS", () => {
    expect(formatInvoiceDateForCalendar("2026-12-01", "bs")).toMatch(/BS$/);
  });
});

describe("formatInvoiceAdNoteWhenBs", () => {
  it("is null for AD calendar preference", () => {
    expect(formatInvoiceAdNoteWhenBs("2026-12-01", "ad")).toBeNull();
  });

  it("shows AD note when primary calendar is BS", () => {
    expect(formatInvoiceAdNoteWhenBs("2026-12-01", "bs")).toBe("AD 2026-12-01");
  });
});
