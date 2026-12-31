import { roundRupees } from "~/features/finance/utils/currency";
import { BS_SHORT_MONTH_NAMES, formatIsoParts, toBsDate } from "~/lib/nepali-date";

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

const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
] as const;

const TENS = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
] as const;

function twoDigitsToWords(value: number): string {
  if (value < 20) {
    return ONES[value];
  }
  const ten = Math.floor(value / 10);
  const one = value % 10;
  return one > 0 ? `${TENS[ten]}-${ONES[one]}` : TENS[ten];
}

function threeDigitsToWords(value: number): string {
  const hundred = Math.floor(value / 100);
  const rest = value % 100;
  if (hundred === 0) {
    return twoDigitsToWords(rest);
  }
  if (rest === 0) {
    return `${ONES[hundred]} Hundred`;
  }
  return `${ONES[hundred]} Hundred ${twoDigitsToWords(rest)}`;
}

/**
 * Converts a non-negative integer into South Asian / Nepal English words
 * (Arab, Crore, Lakh, Thousand, Hundred).
 */
function integerToSouthAsianWords(value: number): string {
  if (value === 0) {
    return "Zero";
  }

  const parts: string[] = [];
  let remaining = value;

  const arab = Math.floor(remaining / 1_000_000_000);
  if (arab > 0) {
    parts.push(`${integerToSouthAsianWords(arab)} Arab`);
    remaining %= 1_000_000_000;
  }

  const crore = Math.floor(remaining / 10_000_000);
  if (crore > 0) {
    parts.push(`${twoDigitsToWords(crore)} Crore`);
    remaining %= 10_000_000;
  }

  const lakh = Math.floor(remaining / 100_000);
  if (lakh > 0) {
    parts.push(`${twoDigitsToWords(lakh)} Lakh`);
    remaining %= 100_000;
  }

  const thousand = Math.floor(remaining / 1_000);
  if (thousand > 0) {
    parts.push(`${twoDigitsToWords(thousand)} Thousand`);
    remaining %= 1_000;
  }

  if (remaining > 0) {
    parts.push(threeDigitsToWords(remaining));
  }

  return parts.join(" ");
}

export function amountToWordsNpr(amount: number): string {
  const safe = Number.isFinite(amount) && amount > 0 ? roundRupees(amount) : 0;
  const rupees = Math.floor(safe);
  const paisa = Math.round((safe - rupees) * 100);

  if (rupees === 0 && paisa === 0) {
    return "Rupees Zero Only";
  }

  if (paisa === 0) {
    return `Rupees ${integerToSouthAsianWords(rupees)} Only`;
  }

  if (rupees === 0) {
    return `${twoDigitsToWords(paisa)} Paisa Only`;
  }

  return `Rupees ${integerToSouthAsianWords(rupees)} and ${twoDigitsToWords(paisa)} Paisa Only`;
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
