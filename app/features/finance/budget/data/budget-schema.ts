import type { BudgetEntry } from "../types";
import { normalizeNonNegativeAmount } from "../utils/budget-format";

export interface BudgetEntryRow extends Record<string, unknown> {
  id: string;
  date: string;
  title: string;
  category: string;
  amount: number;
  note: string;
  created_at: string;
  updated_at: string;
}

export interface BudgetLimitRow extends Record<string, unknown> {
  period_key: string;
  amount: number;
}

const DEFAULT_CATEGORY = "Other";

export const BUDGET_ENTRY_COLUMNS_SQL =
  "id, date, title, category, amount, note, created_at, updated_at";

export const BUDGET_LIMIT_COLUMNS_SQL = "period_key, amount";

export const CREATE_BUDGET_TABLES_SQL = `
  CREATE TABLE IF NOT EXISTS budget_entries (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Other',
    -- Legacy column retained for compatibility with existing local OPFS databases.
    type TEXT NOT NULL DEFAULT 'expense',
    amount REAL NOT NULL DEFAULT 0,
    note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS budget_limits (
    period_key TEXT PRIMARY KEY,
    amount REAL NOT NULL
  );
`;

export function normalizeBudgetCategory(raw: string | null | undefined): string {
  const trimmed = raw?.trim();
  return trimmed ? trimmed : DEFAULT_CATEGORY;
}

export function mapBudgetEntryRow(row: BudgetEntryRow): BudgetEntry {
  return {
    id: row.id,
    date: row.date,
    title: row.title,
    category: normalizeBudgetCategory(row.category),
    amount: normalizeNonNegativeAmount(Number(row.amount)),
    note: row.note ?? "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
