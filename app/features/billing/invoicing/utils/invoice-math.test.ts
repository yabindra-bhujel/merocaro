import { describe, expect, it } from "vitest";

import {
  amountToWordsNpr,
  buildPreviewSubjectLine,
  calculateDocumentTotals,
  getDocHeading,
  isValidQrDataUrl,
  resolveDocNumberForType,
  suggestNextDocNumber,
} from "./invoice-math";

describe("calculateDocumentTotals", () => {
  const items = [
    { quantity: 2, unitPrice: 1500 },
    { quantity: 1, unitPrice: 2000 },
  ];

  it("calculates totals with no VAT", () => {
    expect(
      calculateDocumentTotals({
        items,
        discountAmount: 500,
        taxMode: "none",
        vatRate: 0.13,
      }),
    ).toEqual({
      subtotal: 5000,
      discountAmount: 500,
      taxableAmount: 4500,
      vatAmount: 0,
      grandTotal: 4500,
    });
  });

  it("adds 13% VAT on discounted subtotal", () => {
    expect(
      calculateDocumentTotals({
        items,
        discountAmount: 0,
        taxMode: "add",
        vatRate: 0.13,
      }),
    ).toEqual({
      subtotal: 5000,
      discountAmount: 0,
      taxableAmount: 5000,
      vatAmount: 650,
      grandTotal: 5650,
    });
  });

  it("extracts 13% VAT when tax is inclusive", () => {
    expect(
      calculateDocumentTotals({
        items: [{ quantity: 1, unitPrice: 11300 }],
        discountAmount: 0,
        taxMode: "extract",
        vatRate: 0.13,
      }),
    ).toEqual({
      subtotal: 11300,
      discountAmount: 0,
      taxableAmount: 10000,
      vatAmount: 1300,
      grandTotal: 11300,
    });
  });

  it("clamps discount so grand total never goes negative", () => {
    expect(
      calculateDocumentTotals({
        items: [{ quantity: 1, unitPrice: 1000 }],
        discountAmount: 5000,
        taxMode: "add",
        vatRate: 0.13,
      }),
    ).toEqual({
      subtotal: 1000,
      discountAmount: 1000,
      taxableAmount: 0,
      vatAmount: 0,
      grandTotal: 0,
    });
  });
});

describe("amountToWordsNpr", () => {
  it("formats zero", () => {
    expect(amountToWordsNpr(0)).toBe("Rupees Zero Only");
  });

  it("uses South Asian lakh/crore grouping", () => {
    expect(amountToWordsNpr(125450)).toBe(
      "Rupees One Lakh Twenty-Five Thousand Four Hundred Fifty Only",
    );
    expect(amountToWordsNpr(20000000)).toBe("Rupees Two Crore Only");
  });

  it("includes paisa when fractional", () => {
    expect(amountToWordsNpr(105.5)).toBe("Rupees One Hundred Five and Fifty Paisa Only");
  });
});

describe("suggestNextDocNumber", () => {
  it("generates fiscal-year-prefixed sequential numbers", () => {
    const first = suggestNextDocNumber("invoice", [], "2026-12-31");
    expect(first).toBe("INV-8384-001");

    const next = suggestNextDocNumber(
      "invoice",
      [
        { type: "invoice", docNumber: "INV-8384-001" },
        { type: "invoice", docNumber: "INV-8384-004" },
      ],
      "2026-12-31",
    );
    expect(next).toBe("INV-8384-005");
  });

  it("uses type-specific prefixes", () => {
    expect(suggestNextDocNumber("quotation", [], "2026-12-31")).toBe("QTN-8384-001");
    expect(suggestNextDocNumber("proforma", [], "2026-12-31")).toBe("PRO-8384-001");
  });
});

describe("isValidQrDataUrl", () => {
  it("allows empty string and base64 png/jpeg/webp", () => {
    expect(isValidQrDataUrl("")).toBe(true);
    expect(isValidQrDataUrl("data:image/png;base64,iVBORw0KGgo=")).toBe(true);
    expect(isValidQrDataUrl("data:image/jpeg;base64,/9j/4AAQ")).toBe(true);
    expect(isValidQrDataUrl("data:image/webp;base64,UklGRg==")).toBe(true);
  });

  it("rejects non-image or svg data URLs", () => {
    expect(isValidQrDataUrl("data:image/svg+xml;base64,PHN2Zz4=")).toBe(false);
    expect(isValidQrDataUrl("javascript:alert(1)")).toBe(false);
  });
});

describe("getDocHeading", () => {
  it("shows TAX INVOICE only for invoices with VAT enabled", () => {
    expect(getDocHeading("invoice", "add")).toBe("TAX INVOICE");
    expect(getDocHeading("invoice", "extract")).toBe("TAX INVOICE");
    expect(getDocHeading("invoice", "none")).toBe("INVOICE");
    expect(getDocHeading("quotation", "add")).toBe("QUOTATION");
    expect(getDocHeading("proforma", "add")).toBe("PROFORMA INVOICE");
  });
});

describe("resolveDocNumberForType", () => {
  it("swaps prefix when current number is auto-generated or empty", () => {
    expect(resolveDocNumberForType("QTN-8384-001", "invoice", [], "2026-12-31")).toBe(
      "INV-8384-001",
    );
    expect(resolveDocNumberForType("INV-8384-001", "proforma", [], "2026-12-31")).toBe(
      "PRO-8384-001",
    );
    expect(resolveDocNumberForType("", "quotation", [], "2026-12-31")).toBe("QTN-8384-001");
  });

  it("preserves custom user-entered document numbers", () => {
    expect(resolveDocNumberForType("CUSTOM-2026-A", "invoice", [], "2026-12-31")).toBe(
      "CUSTOM-2026-A",
    );
  });
});

describe("buildPreviewSubjectLine", () => {
  it("uses the first non-empty line item description", () => {
    expect(buildPreviewSubjectLine([{ description: " " }, { description: "Consulting" }])).toBe(
      "Consulting",
    );
  });
});
