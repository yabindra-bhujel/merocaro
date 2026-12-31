import { normalizeNonNegativeAmount } from "../../utils/budget-format";
import type { HisabDirection, HisabEntry } from "../types";

export interface HisabRow extends Record<string, unknown> {
  id: string;
  person: string;
  direction: string;
  amount: number;
  date: string;
  note: string;
  settled: number;
  settled_at: string | null;
  created_at: string;
  updated_at: string;
}

export const HISAB_COLUMNS_SQL =
  "id, person, direction, amount, date, note, settled, settled_at, created_at, updated_at";

export const CREATE_HISAB_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS hisab_entries (
    id TEXT PRIMARY KEY,
    person TEXT NOT NULL,
    direction TEXT NOT NULL DEFAULT 'lent',
    amount REAL NOT NULL DEFAULT 0,
    date TEXT NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    settled INTEGER NOT NULL DEFAULT 0,
    settled_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
`;

export function normalizeHisabDirection(raw: string): HisabDirection {
  return raw === "borrowed" ? "borrowed" : "lent";
}

export function mapHisabRow(row: HisabRow): HisabEntry {
  return {
    id: row.id,
    person: row.person.trim(),
    direction: normalizeHisabDirection(row.direction),
    amount: normalizeNonNegativeAmount(Number(row.amount)),
    date: row.date,
    note: row.note ?? "",
    settled: Number(row.settled) === 1,
    settledAt: row.settled_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
