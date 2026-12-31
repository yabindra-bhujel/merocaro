import { describe, expect, it } from "vitest";

import { mapBusinessDocRow, type BusinessDocumentRow } from "./invoice-schema";

describe("mapBusinessDocRow", () => {
  it("maps a valid row including nested JSON fields", () => {
    const row: BusinessDocumentRow = {
      id: "doc-1",
      type: "quotation",
      doc_number: "QTN-8384-001",
      status: "sent",
      issue_date: "2026-12-31",
      due_date: "2027-01-15",
      from_json: JSON.stringify({
        name: "Mero Studio",
        address: "Lalitpur",
        panVat: "123456789",
        phone: "9800000000",
        email: "hi@example.com",
      }),
      to_json: JSON.stringify({ name: "Acme Nepal" }),
      items_json: JSON.stringify([
        { id: "i1", description: "Web Design", quantity: 1, unit: "proj", unitPrice: 50000 },
      ]),
      discount_amount: 1000,
      tax_mode: "add",
      vat_rate: 0.13,
      payment_info: "Nabil Bank",
      notes: "Thank you",
      qr_data_url: "data:image/png;base64,iVBORw0KGgo=",
      created_at: "2026-12-31T00:00:00.000Z",
      updated_at: "2026-12-31T01:00:00.000Z",
    };

    const mapped = mapBusinessDocRow(row);
    expect(mapped.type).toBe("quotation");
    expect(mapped.status).toBe("sent");
    expect(mapped.from.name).toBe("Mero Studio");
    expect(mapped.to.name).toBe("Acme Nepal");
    expect(mapped.to.address).toBe("");
    expect(mapped.items).toHaveLength(1);
    expect(mapped.items[0].unitPrice).toBe(50000);
    expect(mapped.qrDataUrl).toBe("data:image/png;base64,iVBORw0KGgo=");
  });

  it("falls back safely on invalid enum values, malformed JSON, and unsafe QR URLs", () => {
    const row: BusinessDocumentRow = {
      id: "doc-2",
      type: "unknown",
      doc_number: "",
      status: "invalid",
      issue_date: "2026-12-31",
      due_date: "",
      from_json: "{broken",
      to_json: "{broken",
      items_json: "{broken",
      discount_amount: -10,
      tax_mode: "weird",
      vat_rate: -1,
      payment_info: "",
      notes: "",
      qr_data_url: "data:image/svg+xml;base64,PHN2Zz4=",
      created_at: "2026-12-31T00:00:00.000Z",
      updated_at: "2026-12-31T00:00:00.000Z",
    };

    const mapped = mapBusinessDocRow(row);
    expect(mapped.type).toBe("invoice");
    expect(mapped.status).toBe("draft");
    expect(mapped.taxMode).toBe("none");
    expect(mapped.discountAmount).toBe(0);
    expect(mapped.vatRate).toBe(0.13);
    expect(mapped.items).toEqual([]);
    expect(mapped.qrDataUrl).toBe("");
  });
});
