import { roundRupees } from "~/lib/currency";
import { BS_SHORT_MONTH_NAMES, formatIsoParts, toBsDate } from "~/lib/nepali-date";
export { amountToWordsNpr } from "~/lib/npr-words";

import type {
  BusinessDocTotals,
  BusinessDocType,
  BusinessDocument,
  InvoiceTaxMode,
} from "../types";

export const DOC_TYPE_LABELS: Record<BusinessDocType, string> = {
  invoice: "Invoice",
  quotation: "Quotation",
  proforma: "Proforma",
};

export const DOC_TYPE_HEADINGS: Record<BusinessDocType, string> = {
  invoice: "INVOICE",
  quotation: "QUOTATION",
  proforma: "PROFORMA INVOICE",
};

const DOC_TYPE_PREFIXES: Record<BusinessDocType, string> = {
  invoice: "INV",
  quotation: "QTN",
  proforma: "PRO",
};

const QR_DATA_URL_PATTERN = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
const MAX_QR_DATA_URL_LENGTH = 500_000;

export function calculateDocumentTotals(input: {
  items: readonly { quantity: number; unitPrice: number }[];
  discountAmount: number;
  taxMode: InvoiceTaxMode;
  vatRate: number;
}): BusinessDocTotals {
  const rawSubtotal = input.items.reduce((sum, item) => {
    const qty = Number.isFinite(item.quantity) && item.quantity > 0 ? item.quantity : 0;
    const price = Number.isFinite(item.unitPrice) && item.unitPrice > 0 ? item.unitPrice : 0;
    return sum + qty * price;
  }, 0);

  const subtotal = roundRupees(rawSubtotal);
  const clampedDiscount = Math.min(
    subtotal,
    Math.max(0, Number.isFinite(input.discountAmount) ? roundRupees(input.discountAmount) : 0),
  );
  const afterDiscount = roundRupees(subtotal - clampedDiscount);
  const safeRate = Number.isFinite(input.vatRate) && input.vatRate >= 0 ? input.vatRate : 0;

  if (input.taxMode === "add") {
    const vatAmount = roundRupees(afterDiscount * safeRate);
    return {
      subtotal,
      discountAmount: clampedDiscount,
      taxableAmount: afterDiscount,
      vatAmount,
      grandTotal: roundRupees(afterDiscount + vatAmount),
    };
  }

  if (input.taxMode === "extract") {
    const taxableAmount = roundRupees(afterDiscount / (1 + safeRate));
    const vatAmount = roundRupees(afterDiscount - taxableAmount);
    return {
      subtotal,
      discountAmount: clampedDiscount,
      taxableAmount,
      vatAmount,
      grandTotal: afterDiscount,
    };
  }

  return {
    subtotal,
    discountAmount: clampedDiscount,
    taxableAmount: afterDiscount,
    vatAmount: 0,
    grandTotal: afterDiscount,
  };
}

function getFiscalYearShortCode(adIso: string): string {
  try {
    const bs = toBsDate(adIso);
    const startYear = bs.month >= 4 ? bs.year : bs.year - 1;
    const endYear = startYear + 1;
    return `${String(startYear).slice(-2)}${String(endYear).slice(-2)}`;
  } catch {
    return "0000";
  }
}

export function suggestNextDocNumber(
  type: BusinessDocType,
  existingDocs: readonly Pick<BusinessDocument, "type" | "docNumber">[],
  issueDate: string,
): string {
  const prefix = `${DOC_TYPE_PREFIXES[type]}-${getFiscalYearShortCode(issueDate)}-`;
  let maxSeq = 0;

  for (const doc of existingDocs) {
    if (!doc.docNumber.startsWith(prefix)) {
      continue;
    }
    const suffix = doc.docNumber.slice(prefix.length);
    const parsed = Number.parseInt(suffix, 10);
    if (Number.isFinite(parsed) && parsed > maxSeq) {
      maxSeq = parsed;
    }
  }

  return `${prefix}${String(maxSeq + 1).padStart(3, "0")}`;
}

const AUTO_DOC_NUMBER_PATTERN = /^(INV|QTN|PRO)-\d{4}-\d+$/;

/**
 * When the user switches document type, swap the prefix automatically if the
 * current number is empty or still uses an auto-generated pattern.
 */
export function resolveDocNumberForType(
  currentDocNumber: string,
  nextType: BusinessDocType,
  existingDocs: readonly Pick<BusinessDocument, "type" | "docNumber">[],
  issueDate: string,
): string {
  const trimmed = currentDocNumber.trim();
  if (!trimmed || AUTO_DOC_NUMBER_PATTERN.test(trimmed)) {
    return suggestNextDocNumber(nextType, existingDocs, issueDate);
  }
  return currentDocNumber;
}

export function formatBsDateLabel(adIso: string): string {
  if (!adIso) {
    return "";
  }
  try {
    const bs = toBsDate(adIso);
    const monthName = BS_SHORT_MONTH_NAMES[bs.month - 1] ?? String(bs.month);
    return `${monthName} ${bs.day}, ${bs.year} (${formatIsoParts(bs.year, bs.month, bs.day)})`;
  } catch {
    return "";
  }
}

export function isValidQrDataUrl(value: string): boolean {
  if (!value) {
    return true;
  }
  if (value.length > MAX_QR_DATA_URL_LENGTH) {
    return false;
  }
  return QR_DATA_URL_PATTERN.test(value);
}

export function getDocDisplayTitle(doc: Pick<BusinessDocument, "docNumber" | "type">): string {
  return doc.docNumber.trim() || DOC_TYPE_LABELS[doc.type];
}

export function getDocHeading(type: BusinessDocType, taxMode: InvoiceTaxMode): string {
  if (type === "invoice" && taxMode !== "none") {
    return "TAX INVOICE";
  }
  return DOC_TYPE_HEADINGS[type];
}

/** One-line lead-in above line items (Japan-style placement, English copy for Nepal). */
export const DOC_PREVIEW_INTRO: Record<BusinessDocType, string> = {
  invoice: "Please remit payment for the following items by the due date.",
  quotation: "We are pleased to submit the following quotation.",
  proforma: "This proforma invoice is issued for your planning and approval.",
};

export function buildPreviewSubjectLine(
  items: readonly { description: string }[],
  fallback = "Services / goods as listed",
): string {
  const first = items.find((item) => item.description.trim())?.description.trim();
  return first ?? fallback;
}
