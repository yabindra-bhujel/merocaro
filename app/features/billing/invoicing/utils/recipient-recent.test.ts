import { describe, expect, it } from "vitest";

import { EMPTY_INVOICE_PARTY, type BusinessDocument } from "../types";
import { listRecentBillToParties } from "./recipient-recent";

function stubDoc(
  partial: Partial<BusinessDocument> & Pick<BusinessDocument, "id" | "to">,
): BusinessDocument {
  return {
    type: "invoice",
    docNumber: "INV-001",
    status: "draft",
    issueDate: "2026-01-01",
    dueDate: "",
    from: { ...EMPTY_INVOICE_PARTY },
    items: [],
    discountAmount: 0,
    taxMode: "none",
    vatRate: 0.13,
    paymentInfo: "",
    notes: "",
    qrDataUrl: "",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...partial,
  };
}

describe("listRecentBillToParties", () => {
  it("dedupes by name and pan, preserves document order", () => {
    const docs = [
      stubDoc({
        id: "1",
        to: { ...EMPTY_INVOICE_PARTY, name: "Acme" },
        updatedAt: "2026-01-03T00:00:00.000Z",
      }),
      stubDoc({
        id: "2",
        to: { ...EMPTY_INVOICE_PARTY, name: "Beta Corp", phone: "9800000000" },
        updatedAt: "2026-01-02T00:00:00.000Z",
      }),
      stubDoc({
        id: "3",
        to: { ...EMPTY_INVOICE_PARTY, name: "Acme" },
        updatedAt: "2026-01-01T00:00:00.000Z",
      }),
    ];

    const recent = listRecentBillToParties(docs);
    expect(recent.map((p) => p.name)).toEqual(["Acme", "Beta Corp"]);
    expect(recent[1]?.phone).toBe("9800000000");
  });

  it("skips empty client names", () => {
    const docs = [
      stubDoc({ id: "1", to: { ...EMPTY_INVOICE_PARTY, name: "   " } }),
      stubDoc({ id: "2", to: { ...EMPTY_INVOICE_PARTY, name: "Client" } }),
    ];
    expect(listRecentBillToParties(docs)).toHaveLength(1);
  });
});
