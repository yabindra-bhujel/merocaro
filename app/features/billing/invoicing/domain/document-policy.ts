import type { BusinessDocDisplayStatus, BusinessDocStatus, BusinessDocType } from "../types";

export interface DocumentFieldPolicy {
  readonly secondaryDateLabel: string;
  readonly showPaymentDetails: boolean;
  readonly showQrCode: boolean;
  readonly showAmountInWords: boolean;
  readonly canConvertTo: readonly BusinessDocType[];
}

export interface StatusMeta {
  readonly label: string;
  readonly badgeClass: string;
  readonly stampLabel?: string;
  readonly stampClass?: string;
}

const ALLOWED_STATUSES_BY_TYPE: Record<BusinessDocType, readonly BusinessDocStatus[]> = {
  quotation: ["draft", "sent"],
  proforma: ["draft", "sent"],
  invoice: ["draft", "sent", "paid"],
};

const ALLOWED_TRANSITIONS: Record<
  BusinessDocType,
  Partial<Record<BusinessDocStatus, readonly BusinessDocStatus[]>>
> = {
  quotation: {
    draft: ["sent"],
    sent: ["draft"],
  },
  proforma: {
    draft: ["sent"],
    sent: ["draft"],
  },
  invoice: {
    draft: ["sent"],
    sent: ["paid", "draft"],
    paid: ["sent"],
  },
};

export const DOCUMENT_FIELD_POLICY: Record<BusinessDocType, DocumentFieldPolicy> = {
  quotation: {
    secondaryDateLabel: "Valid Until",
    showPaymentDetails: false,
    showQrCode: false,
    showAmountInWords: false,
    canConvertTo: ["proforma", "invoice"],
  },
  proforma: {
    secondaryDateLabel: "Valid Until",
    showPaymentDetails: true,
    showQrCode: true,
    showAmountInWords: true,
    canConvertTo: ["invoice"],
  },
  invoice: {
    secondaryDateLabel: "Due Date",
    showPaymentDetails: true,
    showQrCode: true,
    showAmountInWords: true,
    canConvertTo: [],
  },
};

const STATUS_META: Record<BusinessDocDisplayStatus, StatusMeta> = {
  draft: {
    label: "Draft",
    badgeClass: "bg-muted text-muted-foreground",
  },
  sent: {
    label: "Sent",
    badgeClass: "bg-sky-500/12 text-sky-700 dark:text-sky-400",
  },
  paid: {
    label: "Paid",
    badgeClass: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400",
    stampLabel: "PAID",
    stampClass: "border-emerald-600/40 text-emerald-700",
  },
  overdue: {
    label: "Overdue",
    badgeClass: "bg-rose-500/12 text-rose-700 dark:text-rose-400",
    stampLabel: "OVERDUE",
    stampClass: "border-rose-600/40 text-rose-700",
  },
};

export function getAllowedStatuses(type: BusinessDocType): readonly BusinessDocStatus[] {
  return ALLOWED_STATUSES_BY_TYPE[type];
}

export function normalizeStatusForType(
  type: BusinessDocType,
  rawStatus: string,
): BusinessDocStatus {
  const allowed = ALLOWED_STATUSES_BY_TYPE[type];
  if (allowed.includes(rawStatus as BusinessDocStatus)) {
    return rawStatus as BusinessDocStatus;
  }
  return "draft";
}

export function getValidTransitions(doc: {
  type: BusinessDocType;
  status: BusinessDocStatus;
}): readonly BusinessDocStatus[] {
  return ALLOWED_TRANSITIONS[doc.type][doc.status] ?? [];
}

export function canTransitionStatus(
  doc: { type: BusinessDocType; status: BusinessDocStatus },
  nextStatus: BusinessDocStatus,
): boolean {
  return getValidTransitions(doc).includes(nextStatus);
}

/** Only draft documents can be freely edited; finalized ones must be reopened or duplicated. */
export function isDocumentEditable(doc: { status: BusinessDocStatus }): boolean {
  return doc.status === "draft";
}

/** Document type can only be switched while in draft state. */
export function canChangeDocType(doc: { status: BusinessDocStatus }): boolean {
  return doc.status === "draft";
}

/** Show payment details / QR on preview only when the doc type requests payment and it isn't paid. */
export function shouldShowPaymentOnPreview(doc: {
  type: BusinessDocType;
  status: BusinessDocStatus;
}): boolean {
  const policy = DOCUMENT_FIELD_POLICY[doc.type];
  if (!policy.showPaymentDetails) {
    return false;
  }
  return doc.status !== "paid";
}

export function shouldShowQrOnPreview(doc: {
  type: BusinessDocType;
  status: BusinessDocStatus;
  qrDataUrl: string;
}): boolean {
  if (!doc.qrDataUrl) {
    return false;
  }
  const policy = DOCUMENT_FIELD_POLICY[doc.type];
  if (!policy.showQrCode) {
    return false;
  }
  return doc.status !== "paid";
}

/**
 * Derives `overdue` for unpaid sent invoices without storing time-dependent state in SQLite.
 */
export function deriveDisplayStatus(
  doc: { type: BusinessDocType; status: BusinessDocStatus; dueDate: string },
  todayIso: string,
): BusinessDocDisplayStatus {
  if (doc.type === "invoice" && doc.status === "sent" && doc.dueDate && doc.dueDate < todayIso) {
    return "overdue";
  }
  return doc.status;
}

export function getStatusMeta(status: BusinessDocDisplayStatus): StatusMeta {
  return STATUS_META[status];
}

export function getTransitionActionLabel(from: BusinessDocStatus, to: BusinessDocStatus): string {
  if (to === "draft") {
    return "Reopen as Draft";
  }
  if (to === "sent") {
    return from === "paid" ? "Reopen as Sent" : "Mark as Sent";
  }
  return "Mark as Paid";
}
