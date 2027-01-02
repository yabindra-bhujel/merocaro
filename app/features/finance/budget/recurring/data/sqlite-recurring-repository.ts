import { createSchemaInitializer, type SqlDatabase } from "~/lib/db/database";
import { getLocalDatabase } from "~/lib/db/sqlite-client";
import { clearTombstone, recordTombstones, type TombstoneEntry } from "~/lib/db/tombstones";

import { normalizeNonNegativeAmount } from "../../utils/budget-format";
import type { RecurringItem, RecurringItemInput } from "../types";
import type { RecurringRepository } from "./recurring-repository";
import {
  type AppliedLogRow,
  CREATE_RECURRING_TABLES_SQL,
  RECURRING_COLUMNS_SQL,
  type RecurringRow,
  clampDayOfMonth,
  mapRecurringRow,
} from "./recurring-schema";

export function createSqliteRecurringRepository(
  database: SqlDatabase = getLocalDatabase(),
): RecurringRepository {
  const ensureSchema = createSchemaInitializer(() => database.exec(CREATE_RECURRING_TABLES_SQL));

  async function getById(id: string): Promise<RecurringItem> {
    const rows = await database.query<RecurringRow>(
      `SELECT ${RECURRING_COLUMNS_SQL} FROM budget_recurring_items WHERE id = ?`,
      [id],
    );
    if (rows.length === 0) {
      throw new Error("Recurring item not found");
    }
    return mapRecurringRow(rows[0]);
  }

  return {
    async listItems(): Promise<RecurringItem[]> {
      await ensureSchema();
      const rows = await database.query<RecurringRow>(
        `SELECT ${RECURRING_COLUMNS_SQL}
         FROM budget_recurring_items
         ORDER BY active DESC, day_of_month ASC, title ASC`,
      );
      return rows.map(mapRecurringRow);
    },

    async createItem(input: RecurringItemInput): Promise<RecurringItem> {
      await ensureSchema();
      const now = new Date().toISOString();
      const item: RecurringItem = {
        id: crypto.randomUUID(),
        title: input.title.trim(),
        category: input.category?.trim() || "Bills",
        amount: normalizeNonNegativeAmount(input.amount),
        dayOfMonth: clampDayOfMonth(input.dayOfMonth),
        active: true,
        note: input.note.trim(),
        createdAt: now,
        updatedAt: now,
      };

      await database.exec(
        `INSERT INTO budget_recurring_items (${RECURRING_COLUMNS_SQL})
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          item.id,
          item.title,
          item.category,
          item.amount,
          item.dayOfMonth,
          1,
          item.note,
          item.createdAt,
          item.updatedAt,
        ],
      );

      return item;
    },

    async setActive(id: string, active: boolean): Promise<RecurringItem> {
      await ensureSchema();
      await database.exec(
        `UPDATE budget_recurring_items
         SET active = ?, updated_at = ?
         WHERE id = ?`,
        [active ? 1 : 0, new Date().toISOString(), id],
      );
      return getById(id);
    },

    async removeItem(id: string): Promise<void> {
      await ensureSchema();
      const appliedLogs = await database.query<{ period_key: string }>(
        `SELECT period_key FROM budget_recurring_logs WHERE recurring_id = ?`,
        [id],
      );
      await database.exec(`DELETE FROM budget_recurring_items WHERE id = ?`, [id]);
      await database.exec(`DELETE FROM budget_recurring_logs WHERE recurring_id = ?`, [id]);

      const tombstones: TombstoneEntry[] = [
        { tableName: "budget_recurring_items", primaryKeyValues: [id] },
        ...appliedLogs.map((row) => ({
          tableName: "budget_recurring_logs",
          primaryKeyValues: [id, row.period_key],
        })),
      ];
      await recordTombstones(database, tombstones);
    },

    async listAppliedIds(periodKey: string): Promise<string[]> {
      await ensureSchema();
      const rows = await database.query<AppliedLogRow>(
        `SELECT recurring_id FROM budget_recurring_logs WHERE period_key = ?`,
        [periodKey],
      );
      return rows.map((row) => row.recurring_id);
    },

    async markApplied(recurringId: string, periodKey: string): Promise<void> {
      await ensureSchema();
      await database.exec(
        `INSERT OR IGNORE INTO budget_recurring_logs (recurring_id, period_key, applied_at)
         VALUES (?, ?, ?)`,
        [recurringId, periodKey, new Date().toISOString()],
      );
      await clearTombstone(database, "budget_recurring_logs", [recurringId, periodKey]);
    },
  };
}
