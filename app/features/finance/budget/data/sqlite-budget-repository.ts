import {
  createSchemaInitializer,
  type SqlDatabase,
} from "~/lib/db/database";
import { getLocalDatabase } from "~/lib/db/sqlite-client";

import type { BudgetEntry, BudgetEntryInput } from "../types";
import type { BudgetRepository } from "./budget-repository";

interface BudgetEntryRow extends Record<string, unknown> {
  id: string;
  date: string;
  title: string;
  category: string;
  amount: number;
  note: string;
  created_at: string;
  updated_at: string;
}

interface BudgetLimitRow extends Record<string, unknown> {
  period_key: string;
  amount: number;
}

const DEFAULT_CATEGORY = "Other";

const ENTRY_COLUMNS_SQL =
  "id, date, title, category, amount, note, created_at, updated_at";

const CREATE_TABLES_SQL = `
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

function normalizeCategory(raw: string | null | undefined): string {
  const trimmed = raw?.trim();
  return trimmed ? trimmed : DEFAULT_CATEGORY;
}

function normalizeEntryAmount(raw: number): number {
  if (!Number.isFinite(raw) || raw < 0) {
    return 0;
  }
  return Math.round(raw * 100) / 100;
}

function mapEntryRow(row: BudgetEntryRow): BudgetEntry {
  return {
    id: row.id,
    date: row.date,
    title: row.title,
    category: normalizeCategory(row.category),
    amount: normalizeEntryAmount(Number(row.amount)),
    note: row.note ?? "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function createSqliteBudgetRepository(
  database: SqlDatabase = getLocalDatabase(),
): BudgetRepository {
  const ensureSchema = createSchemaInitializer(() =>
    database.exec(CREATE_TABLES_SQL),
  );

  async function getEntryById(id: string): Promise<BudgetEntry> {
    const rows = await database.query<BudgetEntryRow>(
      `SELECT ${ENTRY_COLUMNS_SQL} FROM budget_entries WHERE id = ?`,
      [id],
    );

    if (rows.length === 0) {
      throw new Error("Budget entry not found");
    }

    return mapEntryRow(rows[0]);
  }

  return {
    async listEntries(): Promise<BudgetEntry[]> {
      await ensureSchema();
      // Exclude legacy 'income' rows from older builds while preserving the column on disk.
      const rows = await database.query<BudgetEntryRow>(
        `SELECT ${ENTRY_COLUMNS_SQL}
         FROM budget_entries
         WHERE type != 'income'
         ORDER BY date ASC, created_at ASC`,
      );
      return rows.map(mapEntryRow);
    },

    async createEntry(input: BudgetEntryInput): Promise<BudgetEntry> {
      await ensureSchema();
      const now = new Date().toISOString();
      const entry: BudgetEntry = {
        id: crypto.randomUUID(),
        date: input.date,
        title: input.title,
        category: normalizeCategory(input.category),
        amount: normalizeEntryAmount(input.amount),
        note: input.note,
        createdAt: now,
        updatedAt: now,
      };

      await database.exec(
        `INSERT INTO budget_entries (id, date, title, category, type, amount, note, created_at, updated_at)
         VALUES (?, ?, ?, ?, 'expense', ?, ?, ?, ?)`,
        [
          entry.id,
          entry.date,
          entry.title,
          entry.category,
          entry.amount,
          entry.note,
          entry.createdAt,
          entry.updatedAt,
        ],
      );

      return entry;
    },

    async updateEntry(
      id: string,
      input: BudgetEntryInput,
    ): Promise<BudgetEntry> {
      await ensureSchema();
      await database.exec(
        `UPDATE budget_entries
         SET date = ?, title = ?, category = ?, amount = ?, note = ?, updated_at = ?
         WHERE id = ?`,
        [
          input.date,
          input.title,
          normalizeCategory(input.category),
          normalizeEntryAmount(input.amount),
          input.note,
          new Date().toISOString(),
          id,
        ],
      );

      return getEntryById(id);
    },

    async removeEntry(id: string): Promise<void> {
      await ensureSchema();
      await database.exec(`DELETE FROM budget_entries WHERE id = ?`, [id]);
    },

    async listBudgetLimits(): Promise<Record<string, number>> {
      await ensureSchema();
      const rows = await database.query<BudgetLimitRow>(
        `SELECT period_key, amount FROM budget_limits`,
      );
      const limits: Record<string, number> = {};
      for (const row of rows) {
        limits[row.period_key] = normalizeEntryAmount(Number(row.amount));
      }
      return limits;
    },

    async setBudgetLimit(
      periodKey: string,
      amount: number | null,
    ): Promise<void> {
      await ensureSchema();
      if (amount === null || !Number.isFinite(amount) || amount <= 0) {
        await database.exec(
          `DELETE FROM budget_limits WHERE period_key = ?`,
          [periodKey],
        );
        return;
      }

      await database.exec(
        `INSERT INTO budget_limits (period_key, amount)
         VALUES (?, ?)
         ON CONFLICT(period_key) DO UPDATE SET amount = excluded.amount`,
        [periodKey, normalizeEntryAmount(amount)],
      );
    },
  };
}
