import { describe, expect, it } from "vitest";

import {
  canChangeDocType,
  canTransitionStatus,
  deriveDisplayStatus,
  DOCUMENT_FIELD_POLICY,
  getAllowedStatuses,
  isDocumentEditable,
  normalizeStatusForType,
  shouldShowPaymentOnPreview,
  shouldShowQrOnPreview,
} from "./document-policy";

describe("document-policy", () => {
  it("defines minimal status sets per document type", () => {
    expect(getAllowedStatuses("quotation")).toEqual(["draft", "sent"]);
    expect(getAllowedStatuses("proforma")).toEqual(["draft", "sent"]);
    expect(getAllowedStatuses("invoice")).toEqual(["draft", "sent", "paid"]);
  });

  it("normalizes mismatched status values back to draft", () => {
    expect(normalizeStatusForType("quotation", "paid")).toBe("draft");
    expect(normalizeStatusForType("quotation", "accepted")).toBe("draft");
    expect(normalizeStatusForType("proforma", "invoiced")).toBe("draft");
    expect(normalizeStatusForType("invoice", "paid")).toBe("paid");
  });

  it("enforces legal status transitions per type", () => {
    expect(canTransitionStatus({ type: "invoice", status: "draft" }, "sent")).toBe(true);
    expect(canTransitionStatus({ type: "invoice", status: "draft" }, "paid")).toBe(false);
    expect(canTransitionStatus({ type: "invoice", status: "sent" }, "paid")).toBe(true);
    expect(canTransitionStatus({ type: "invoice", status: "paid" }, "sent")).toBe(true);

    expect(canTransitionStatus({ type: "quotation", status: "sent" }, "draft")).toBe(true);
    expect(canTransitionStatus({ type: "quotation", status: "sent" }, "paid")).toBe(false);
  });

  it("locks editing and type switching outside draft", () => {
    expect(isDocumentEditable({ status: "draft" })).toBe(true);
    expect(isDocumentEditable({ status: "sent" })).toBe(false);
    expect(isDocumentEditable({ status: "paid" })).toBe(false);

    expect(canChangeDocType({ status: "draft" })).toBe(true);
    expect(canChangeDocType({ status: "sent" })).toBe(false);
  });

  it("derives overdue only for unpaid sent invoices", () => {
    expect(
      deriveDisplayStatus({ type: "invoice", status: "sent", dueDate: "2026-12-30" }, "2026-12-31"),
    ).toBe("overdue");
    expect(
      deriveDisplayStatus(
        { type: "quotation", status: "sent", dueDate: "2026-12-30" },
        "2026-12-31",
      ),
    ).toBe("sent");
    expect(
      deriveDisplayStatus({ type: "invoice", status: "paid", dueDate: "2026-12-01" }, "2026-12-31"),
    ).toBe("paid");
  });

  it("controls payment info, QR, and conversion targets per type and status", () => {
    expect(DOCUMENT_FIELD_POLICY.quotation.showPaymentDetails).toBe(false);
    expect(DOCUMENT_FIELD_POLICY.quotation.canConvertTo).toEqual(["proforma", "invoice"]);
    expect(DOCUMENT_FIELD_POLICY.proforma.canConvertTo).toEqual(["invoice"]);
    expect(DOCUMENT_FIELD_POLICY.invoice.canConvertTo).toEqual([]);

    expect(shouldShowPaymentOnPreview({ type: "quotation", status: "sent" })).toBe(false);
    expect(shouldShowPaymentOnPreview({ type: "invoice", status: "sent" })).toBe(true);
    expect(shouldShowPaymentOnPreview({ type: "invoice", status: "paid" })).toBe(false);

    expect(
      shouldShowQrOnPreview({
        type: "invoice",
        status: "sent",
        qrDataUrl: "data:image/png;base64,abc",
      }),
    ).toBe(true);
    expect(
      shouldShowQrOnPreview({
        type: "invoice",
        status: "paid",
        qrDataUrl: "data:image/png;base64,abc",
      }),
    ).toBe(false);
    expect(
      shouldShowQrOnPreview({
        type: "quotation",
        status: "sent",
        qrDataUrl: "data:image/png;base64,abc",
      }),
    ).toBe(false);
  });
});
