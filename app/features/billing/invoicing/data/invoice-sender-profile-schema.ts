import { EMPTY_INVOICE_PARTY, type InvoiceParty } from "../types";
import { isValidQrDataUrl } from "../utils/invoice-math";

export interface InvoiceSenderProfileRow extends Record<string, unknown> {
  id: number;
  from_json: string;
  payment_info: string;
  qr_data_url: string;
  updated_at: string;
}

export const INVOICE_SENDER_PROFILE_COLUMNS_SQL =
  "id, from_json, payment_info, qr_data_url, updated_at";

export const CREATE_INVOICE_SENDER_PROFILE_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS invoice_sender_profile (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    from_json TEXT NOT NULL DEFAULT '{}',
    payment_info TEXT NOT NULL DEFAULT '',
    qr_data_url TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL
  );
`;

export interface InvoiceSenderProfile {
  from: InvoiceParty;
  paymentInfo: string;
  qrDataUrl: string;
}

export const SENDER_PROFILE_ROW_ID = 1;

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

export function emptyInvoiceSenderProfile(): InvoiceSenderProfile {
  return {
    from: { ...EMPTY_INVOICE_PARTY },
    paymentInfo: "",
    qrDataUrl: "",
  };
}

export function mapInvoiceSenderProfileRow(row: InvoiceSenderProfileRow): InvoiceSenderProfile {
  const qrDataUrl = row.qr_data_url ?? "";
  return {
    from: parseParty(row.from_json ?? "{}"),
    paymentInfo: row.payment_info ?? "",
    qrDataUrl: isValidQrDataUrl(qrDataUrl) ? qrDataUrl : "",
  };
}

export function sanitizeInvoiceSenderProfile(profile: InvoiceSenderProfile): InvoiceSenderProfile {
  return {
    from: profile.from,
    paymentInfo: profile.paymentInfo,
    qrDataUrl: isValidQrDataUrl(profile.qrDataUrl) ? profile.qrDataUrl : "",
  };
}

export function isInvoiceSenderProfileEmpty(profile: InvoiceSenderProfile): boolean {
  const { from, paymentInfo, qrDataUrl } = profile;
  return (
    !from.name.trim() &&
    !from.address.trim() &&
    !from.panVat.trim() &&
    !from.phone.trim() &&
    !from.email.trim() &&
    !paymentInfo.trim() &&
    !qrDataUrl
  );
}
