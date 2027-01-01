import { normalizeNonNegativeAmount } from "~/lib/currency";
import {
  RENT_STATUSES,
  type RentCharge,
  type RentPayment,
  type RentTenancy,
  type RentTenancyStatus,
} from "../types";

export interface RentTenancyRow extends Record<string, unknown> {
  id: string;
  party_name: string;
  monthly_rent: number;
  start_date: string;
  due_day: number;
  note: string;
  status: string;
  ended_on: string | null;
  created_at: string;
  updated_at: string;
}

export interface RentPaymentRow extends Record<string, unknown> {
  id: string;
  tenancy_id: string;
  period: string;
  amount: number;
  date: string;
  note: string;
  created_at: string;
  updated_at: string;
}

export interface RentChargeRow extends Record<string, unknown> {
  id: string;
  tenancy_id: string;
  period: string;
  electricity: number;
  water: number;
  other: number;
  note: string;
  invoice_id: string;
  created_at: string;
  updated_at: string;
}

export const RENT_TENANCY_COLUMNS_SQL =
  "id, party_name, monthly_rent, start_date, due_day, note, status, ended_on, created_at, updated_at";

export const RENT_PAYMENT_COLUMNS_SQL =
  "id, tenancy_id, period, amount, date, note, created_at, updated_at";

export const RENT_CHARGE_COLUMNS_SQL =
  "id, tenancy_id, period, electricity, water, other, note, invoice_id, created_at, updated_at";

export const CREATE_RENT_TABLES_SQL = `
  CREATE TABLE IF NOT EXISTS rent_tenancies (
    id TEXT PRIMARY KEY,
    party_name TEXT NOT NULL,
    monthly_rent REAL NOT NULL DEFAULT 0,
    start_date TEXT NOT NULL,
    due_day INTEGER NOT NULL DEFAULT 1,
    note TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'active',
    ended_on TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS rent_payments (
    id TEXT PRIMARY KEY,
    tenancy_id TEXT NOT NULL,
    period TEXT NOT NULL,
    amount REAL NOT NULL DEFAULT 0,
    date TEXT NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS rent_charges (
    id TEXT PRIMARY KEY,
    tenancy_id TEXT NOT NULL,
    period TEXT NOT NULL,
    electricity REAL NOT NULL DEFAULT 0,
    water REAL NOT NULL DEFAULT 0,
    other REAL NOT NULL DEFAULT 0,
    note TEXT NOT NULL DEFAULT '',
    invoice_id TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE(tenancy_id, period)
  );
`;

const STATUS_SET = new Set<string>(RENT_STATUSES);
const PERIOD_RE = /^\d{4}-\d{2}$/;

export function normalizeRentStatus(raw: string): RentTenancyStatus {
  return STATUS_SET.has(raw) ? (raw as RentTenancyStatus) : "active";
}

export function normalizeDueDay(raw: number): number {
  if (!Number.isFinite(raw)) {
    return 1;
  }
  const day = Math.trunc(raw);
  if (day < 1) {
    return 1;
  }
  if (day > 28) {
    return 28;
  }
  return day;
}

export function normalizeRentPeriod(raw: string): string {
  const trimmed = raw.trim();
  if (!PERIOD_RE.test(trimmed)) {
    return "";
  }
  const month = Number(trimmed.slice(5, 7));
  if (month < 1 || month > 12) {
    return "";
  }
  return trimmed;
}

export function mapRentTenancyRow(row: RentTenancyRow): RentTenancy {
  return {
    id: row.id,
    partyName: row.party_name.trim(),
    monthlyRent: normalizeNonNegativeAmount(Number(row.monthly_rent)),
    startDate: row.start_date,
    dueDay: normalizeDueDay(Number(row.due_day)),
    note: row.note ?? "",
    status: normalizeRentStatus(row.status),
    endedOn: row.ended_on,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapRentPaymentRow(row: RentPaymentRow): RentPayment {
  return {
    id: row.id,
    tenancyId: row.tenancy_id,
    period: normalizeRentPeriod(row.period) || row.period,
    amount: normalizeNonNegativeAmount(Number(row.amount)),
    date: row.date,
    note: row.note ?? "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapRentChargeRow(row: RentChargeRow): RentCharge {
  return {
    id: row.id,
    tenancyId: row.tenancy_id,
    period: normalizeRentPeriod(row.period) || row.period,
    electricity: normalizeNonNegativeAmount(Number(row.electricity)),
    water: normalizeNonNegativeAmount(Number(row.water)),
    other: normalizeNonNegativeAmount(Number(row.other)),
    note: row.note ?? "",
    invoiceId: row.invoice_id ?? "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
