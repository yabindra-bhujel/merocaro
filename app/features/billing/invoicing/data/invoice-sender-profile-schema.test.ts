import { describe, expect, it } from "vitest";

import {
  isInvoiceSenderProfileEmpty,
  mapInvoiceSenderProfileRow,
  sanitizeInvoiceSenderProfile,
  type InvoiceSenderProfileRow,
} from "./invoice-sender-profile-schema";

describe("invoice-sender-profile schema", () => {
  it("maps row JSON and strips unsafe QR URLs", () => {
    const row: InvoiceSenderProfileRow = {
      id: 1,
      from_json: JSON.stringify({ name: "Mero Studio", address: "Lalitpur" }),
      payment_info: "Nabil Bank",
      qr_data_url: "data:image/png;base64,iVBORw0KGgo=",
      updated_at: "2026-12-31T00:00:00.000Z",
    };

    const mapped = mapInvoiceSenderProfileRow(row);
    expect(mapped.from.name).toBe("Mero Studio");
    expect(mapped.paymentInfo).toBe("Nabil Bank");
    expect(mapped.qrDataUrl).toContain("data:image/png");
  });

  it("detects empty profiles", () => {
    expect(
      isInvoiceSenderProfileEmpty(
        sanitizeInvoiceSenderProfile({
          from: {
            name: "",
            address: "",
            panVat: "",
            phone: "",
            email: "",
          },
          paymentInfo: "",
          qrDataUrl: "",
        }),
      ),
    ).toBe(true);
  });
});
