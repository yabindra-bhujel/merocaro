import { normalizeNonNegativeAmount } from "../../utils/budget-format";
import type { RecurringItem } from "../types";

export interface RecurringRow extends Record<string, unknown> {
  id: string;
  title: string;
  category: string;
  amount: number;
  day_of_month: number;
  active: number;
  note: string;
  created_at: string;
  updated_at: string;
}

export interface AppliedLogRow extends Record<string, unknown> {
  recurring_id: string;
}

export const RECURRING_COLUMNS_SQL =
  "id, title, category, amount, day_of_month, active, note, created_at, updated_at";

export const RECURRING_LOG_COLUMNS_SQL = "recurring_id, period_key, applied_at";

export const CREATE_RECURRING_TABLES_SQL = `
  CREATE TABLE IF NOT EXISTS budget_recurring_items (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Bills',
    amount REAL NOT NULL DEFAULT 0,
    day_of_month INTEGER NOT NULL DEFAULT 1,
    active INTEGER NOT NULL DEFAULT 1,
    note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS budget_recurring_logs (
    recurring_id TEXT NOT NULL,
    period_key TEXT NOT NULL,
    applied_at TEXT NOT NULL,
    PRIMARY KEY (recurring_id, period_key)
  );
`;

export function clampDayOfMonth(raw: number): number {
  if (!Number.isFinite(raw)) {
    return 1;
  }
  return Math.max(1, Math.min(32, Math.trunc(raw)));
}

export function mapRecurringRow(row: RecurringRow): RecurringItem {
  return {
    id: row.id,
    title: row.title,
    category: row.category?.trim() || "Bills",
    amount: normalizeNonNegativeAmount(Number(row.amount)),
    dayOfMonth: clampDayOfMonth(Number(row.day_of_month)),
    active: Number(row.active) === 1,
    note: row.note ?? "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
