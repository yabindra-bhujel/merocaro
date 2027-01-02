import { createSchemaInitializer, type SqlDatabase } from "~/lib/db/database";
import { getLocalDatabase } from "~/lib/db/sqlite-client";
import { recordTombstone } from "~/lib/db/tombstones";

import { normalizeNonNegativeAmount } from "../../utils/budget-format";
import type { HisabEntry, HisabEntryInput } from "../types";
import type { HisabRepository } from "./hisab-repository";
import {
  CREATE_HISAB_TABLE_SQL,
  HISAB_COLUMNS_SQL,
  type HisabRow,
  mapHisabRow,
  normalizeHisabDirection,
} from "./hisab-schema";

export function createSqliteHisabRepository(
  database: SqlDatabase = getLocalDatabase(),
): HisabRepository {
  const ensureSchema = createSchemaInitializer(() => database.exec(CREATE_HISAB_TABLE_SQL));

  async function getById(id: string): Promise<HisabEntry> {
    const rows = await database.query<HisabRow>(
      `SELECT ${HISAB_COLUMNS_SQL} FROM hisab_entries WHERE id = ?`,
      [id],
    );
    if (rows.length === 0) {
      throw new Error("Hisab entry not found");
    }
    return mapHisabRow(rows[0]);
  }

  return {
    async listEntries(): Promise<HisabEntry[]> {
      await ensureSchema();
      const rows = await database.query<HisabRow>(
        `SELECT ${HISAB_COLUMNS_SQL}
         FROM hisab_entries
         ORDER BY settled ASC, date DESC, created_at DESC`,
      );
      return rows.map(mapHisabRow);
    },

    async createEntry(input: HisabEntryInput): Promise<HisabEntry> {
      await ensureSchema();
      const now = new Date().toISOString();
      const entry: HisabEntry = {
        id: crypto.randomUUID(),
        person: input.person.trim(),
        direction: normalizeHisabDirection(input.direction),
        amount: normalizeNonNegativeAmount(input.amount),
        date: input.date,
        note: input.note.trim(),
        settled: false,
        settledAt: null,
        createdAt: now,
        updatedAt: now,
      };

      await database.exec(
        `INSERT INTO hisab_entries (${HISAB_COLUMNS_SQL})
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          entry.id,
          entry.person,
          entry.direction,
          entry.amount,
          entry.date,
          entry.note,
          0,
          null,
          entry.createdAt,
          entry.updatedAt,
        ],
      );

      return entry;
    },

    async setSettled(id: string, settled: boolean): Promise<HisabEntry> {
      await ensureSchema();
      const now = new Date().toISOString();
      await database.exec(
        `UPDATE hisab_entries
         SET settled = ?, settled_at = ?, updated_at = ?
         WHERE id = ?`,
        [settled ? 1 : 0, settled ? now : null, now, id],
      );

      return getById(id);
    },

    async removeEntry(id: string): Promise<void> {
      await ensureSchema();
      await database.exec(`DELETE FROM hisab_entries WHERE id = ?`, [id]);
      await recordTombstone(database, "hisab_entries", [id]);
    },
  };
}
