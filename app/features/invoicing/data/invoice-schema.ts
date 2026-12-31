import { normalizeStatusForType } from "../domain/document-policy";
import {
  EMPTY_INVOICE_PARTY,
  type BusinessDocType,
  type BusinessDocument,
  type InvoiceLineItem,
  type InvoiceParty,
  type InvoiceTaxMode,
} from "../types";
import { isValidQrDataUrl } from "../utils/invoice-math";

export interface BusinessDocumentRow extends Record<string, unknown> {
  id: string;
  type: string;
  doc_number: string;
  status: string;
  issue_date: string;
  due_date: string;
  from_json: string;
  to_json: string;
  items_json: string;
  discount_amount: number;
  tax_mode: string;
  vat_rate: number;
  payment_info: string;
  notes: string;
  qr_data_url: string;
  created_at: string;
  updated_at: string;
}

export const BUSINESS_DOC_COLUMNS_SQL =
  "id, type, doc_number, status, issue_date, due_date, from_json, to_json, items_json, discount_amount, tax_mode, vat_rate, payment_info, notes, qr_data_url, created_at, updated_at";

export const CREATE_BUSINESS_DOCS_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS business_documents (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL DEFAULT 'invoice',
    doc_number TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'draft',
    issue_date TEXT NOT NULL,
    due_date TEXT NOT NULL DEFAULT '',
    from_json TEXT NOT NULL DEFAULT '{}',
    to_json TEXT NOT NULL DEFAULT '{}',
    items_json TEXT NOT NULL DEFAULT '[]',
    discount_amount REAL NOT NULL DEFAULT 0,
    tax_mode TEXT NOT NULL DEFAULT 'none',
    vat_rate REAL NOT NULL DEFAULT 0.13,
    payment_info TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    qr_data_url TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
`;

function parseDocType(raw: string): BusinessDocType {
  if (raw === "quotation" || raw === "proforma") {
    return raw;
  }
  return "invoice";
}

function parseTaxMode(raw: string): InvoiceTaxMode {
  if (raw === "add" || raw === "extract") {
    return raw;
  }
  return "none";
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function parseParty(raw: string): InvoiceParty {
  try {
    const parsed = JSON.parse(raw) as Partial<InvoiceParty>;
    return {
      name: asString(parsed.name),
      address: asString(parsed.address),
      panVat: asString(parsed.panVat),
      phone: asString(parsed.phone),
      email: asString(parsed.email),
    };
  } catch {
    return { ...EMPTY_INVOICE_PARTY };
  }
}

function parseItems(raw: string): InvoiceLineItem[] {
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.map((entry, index) => {
      const item = entry as Partial<InvoiceLineItem>;
      const quantity = Number(item.quantity);
      const unitPrice = Number(item.unitPrice);
      return {
        id: asString(item.id) || `item-${index}`,
        description: asString(item.description),
        quantity: Number.isFinite(quantity) && quantity >= 0 ? quantity : 1,
        unit: asString(item.unit),
        unitPrice: Number.isFinite(unitPrice) && unitPrice >= 0 ? unitPrice : 0,
      };
    });
  } catch {
    return [];
  }
}

export function mapBusinessDocRow(row: BusinessDocumentRow): BusinessDocument {
  const discount = Number(row.discount_amount);
  const vatRate = Number(row.vat_rate);
  const qrDataUrl = row.qr_data_url ?? "";

  const type = parseDocType(row.type);

  return {
    id: row.id,
    type,
    docNumber: row.doc_number ?? "",
    status: normalizeStatusForType(type, row.status),
    issueDate: row.issue_date ?? "",
    dueDate: row.due_date ?? "",
    from: parseParty(row.from_json),
    to: parseParty(row.to_json),
    items: parseItems(row.items_json),
    discountAmount: Number.isFinite(discount) && discount >= 0 ? discount : 0,
    taxMode: parseTaxMode(row.tax_mode),
    vatRate: Number.isFinite(vatRate) && vatRate >= 0 ? vatRate : 0.13,
    paymentInfo: row.payment_info ?? "",
    notes: row.notes ?? "",
    qrDataUrl: isValidQrDataUrl(qrDataUrl) ? qrDataUrl : "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
