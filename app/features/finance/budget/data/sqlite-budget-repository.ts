import { createSchemaInitializer, type SqlDatabase } from "~/lib/db/database";
import { getLocalDatabase } from "~/lib/db/sqlite-client";
import { clearTombstone, recordTombstone } from "~/lib/db/tombstones";

import type { BudgetEntry, BudgetEntryInput } from "../types";
import { normalizeNonNegativeAmount } from "../utils/budget-format";
import type { BudgetRepository } from "./budget-repository";
import {
  BUDGET_ENTRY_COLUMNS_SQL,
  type BudgetEntryRow,
  type BudgetLimitRow,
  CREATE_BUDGET_TABLES_SQL,
  mapBudgetEntryRow,
  normalizeBudgetCategory,
} from "./budget-schema";

export function createSqliteBudgetRepository(
  database: SqlDatabase = getLocalDatabase(),
): BudgetRepository {
  const ensureSchema = createSchemaInitializer(() => database.exec(CREATE_BUDGET_TABLES_SQL));

  async function getEntryById(id: string): Promise<BudgetEntry> {
    const rows = await database.query<BudgetEntryRow>(
      `SELECT ${BUDGET_ENTRY_COLUMNS_SQL} FROM budget_entries WHERE id = ?`,
      [id],
    );

    if (rows.length === 0) {
      throw new Error("Budget entry not found");
    }

    return mapBudgetEntryRow(rows[0]);
  }

  return {
    async listEntries(): Promise<BudgetEntry[]> {
      await ensureSchema();
      // Exclude legacy 'income' rows from older builds while preserving the column on disk.
      const rows = await database.query<BudgetEntryRow>(
        `SELECT ${BUDGET_ENTRY_COLUMNS_SQL}
         FROM budget_entries
         WHERE type != 'income'
         ORDER BY date ASC, created_at ASC`,
      );
      return rows.map(mapBudgetEntryRow);
    },

    async createEntry(input: BudgetEntryInput): Promise<BudgetEntry> {
      await ensureSchema();
      const now = new Date().toISOString();
      const entry: BudgetEntry = {
        id: crypto.randomUUID(),
        date: input.date,
        title: input.title,
        category: normalizeBudgetCategory(input.category),
        amount: normalizeNonNegativeAmount(input.amount),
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

    async updateEntry(id: string, input: BudgetEntryInput): Promise<BudgetEntry> {
      await ensureSchema();
      await database.exec(
        `UPDATE budget_entries
         SET date = ?, title = ?, category = ?, amount = ?, note = ?, updated_at = ?
         WHERE id = ?`,
        [
          input.date,
          input.title,
          normalizeBudgetCategory(input.category),
          normalizeNonNegativeAmount(input.amount),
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
      await recordTombstone(database, "budget_entries", [id]);
    },

    async listBudgetLimits(): Promise<Record<string, number>> {
      await ensureSchema();
      const rows = await database.query<BudgetLimitRow>(
        `SELECT period_key, amount FROM budget_limits`,
      );
      const limits: Record<string, number> = {};
      for (const row of rows) {
        limits[row.period_key] = normalizeNonNegativeAmount(Number(row.amount));
      }
      return limits;
    },

    async setBudgetLimit(periodKey: string, amount: number | null): Promise<void> {
      await ensureSchema();
      if (amount === null || !Number.isFinite(amount) || amount <= 0) {
        await database.exec(`DELETE FROM budget_limits WHERE period_key = ?`, [periodKey]);
        await recordTombstone(database, "budget_limits", [periodKey]);
        return;
      }

      await database.exec(
        `INSERT INTO budget_limits (period_key, amount)
         VALUES (?, ?)
         ON CONFLICT(period_key) DO UPDATE SET amount = excluded.amount`,
        [periodKey, normalizeNonNegativeAmount(amount)],
      );
      await clearTombstone(database, "budget_limits", [periodKey]);
    },
  };
}
