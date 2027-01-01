export type BusinessDocType = "invoice" | "quotation" | "proforma";

export type BusinessDocStatus = "draft" | "sent" | "paid";

/** Derived statuses computed at read time from `status` + date (never stored in DB). */
export type BusinessDocDisplayStatus = BusinessDocStatus | "overdue";

export type InvoiceTaxMode = "none" | "add" | "extract";

export type InvoiceFilter = "all" | BusinessDocType;

export interface InvoiceParty {
  name: string;
  address: string;
  panVat: string;
  phone: string;
  email: string;
}

export interface InvoiceLineItem {
  id: string;
  description: string;
  quantity: number;
  unit: string;
  unitPrice: number;
}

export interface BusinessDocument {
  id: string;
  type: BusinessDocType;
  docNumber: string;
  status: BusinessDocStatus;
  issueDate: string; // AD ISO YYYY-MM-DD
  dueDate: string; // AD ISO YYYY-MM-DD or ""
  from: InvoiceParty;
  to: InvoiceParty;
  items: InvoiceLineItem[];
  discountAmount: number;
  taxMode: InvoiceTaxMode;
  vatRate: number;
  paymentInfo: string;
  notes: string;
  qrDataUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface BusinessDocCreateInput {
  type?: BusinessDocType;
  docNumber?: string;
  status?: BusinessDocStatus;
  issueDate?: string;
  dueDate?: string;
  from?: InvoiceParty;
  to?: InvoiceParty;
  items?: InvoiceLineItem[];
  discountAmount?: number;
  taxMode?: InvoiceTaxMode;
  vatRate?: number;
  paymentInfo?: string;
  notes?: string;
  qrDataUrl?: string;
}

export type BusinessDocUpdateInput = Omit<BusinessDocument, "id" | "createdAt" | "updatedAt">;

export interface BusinessDocTotals {
  subtotal: number;
  discountAmount: number;
  taxableAmount: number;
  vatAmount: number;
  grandTotal: number;
}

export const EMPTY_INVOICE_PARTY: InvoiceParty = {
  name: "",
  address: "",
  panVat: "",
  phone: "",
  email: "",
};

export function createEmptyLineItem(): InvoiceLineItem {
  const id =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `item-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return {
    id,
    description: "",
    quantity: 1,
    unit: "pcs",
    unitPrice: 0,
  };
}
