import { describe, expect, it } from "vitest";

import type { SqlDatabase, SqlParam } from "./database";
import {
  clearTombstone,
  listTombstones,
  recordTombstone,
  recordTombstones,
  serializeTombstoneKey,
  TOMBSTONES_TABLE_NAME,
} from "./tombstones";

function createFakeDb(tableRows: Record<string, Record<string, unknown>[]> = {}) {
  const execCalls: { sql: string; bind?: SqlParam[] }[] = [];

  const db: SqlDatabase = {
    async exec(sql, bind) {
      execCalls.push({ sql, bind });
    },
    query: (async (sql: string) => {
      if (sql.includes("sqlite_master")) {
        return TOMBSTONES_TABLE_NAME in tableRows ? [{ name: TOMBSTONES_TABLE_NAME }] : [];
      }
      return tableRows[TOMBSTONES_TABLE_NAME] ?? [];
    }) as unknown as SqlDatabase["query"],
  };

  return { db, execCalls };
}

describe("tombstones", () => {
  it("serializes single and composite primary keys identically to sync row keys", () => {
    expect(serializeTombstoneKey(["note-1"])).toBe('["note-1"]');
    expect(serializeTombstoneKey(["rec-1", "bs-2083-09"])).toBe('["rec-1","bs-2083-09"]');
    expect(serializeTombstoneKey([1, null])).toBe("[1,null]");
  });

  it("records single and batch tombstones with parameterized SQL", async () => {
    const { db, execCalls } = createFakeDb();

    await recordTombstone(db, "notes", ["n-1"], "2027-01-02T10:00:00.000Z");
    expect(execCalls[0].sql).toContain("CREATE TABLE IF NOT EXISTS sync_tombstones");
    expect(execCalls[1].sql).toContain("INSERT OR REPLACE INTO sync_tombstones");
    expect(execCalls[1].bind).toEqual(["notes", '["n-1"]', "2027-01-02T10:00:00.000Z"]);

    execCalls.length = 0;
    await recordTombstones(db, []);
    expect(execCalls).toHaveLength(0);

    await recordTombstones(
      db,
      [
        { tableName: "rent_charges", primaryKeyValues: ["c-1"] },
        { tableName: "rent_tenancies", primaryKeyValues: ["t-1"] },
      ],
      "2027-01-02T11:00:00.000Z",
    );
    expect(execCalls).toHaveLength(3);
    expect(execCalls[1].bind).toEqual(["rent_charges", '["c-1"]', "2027-01-02T11:00:00.000Z"]);
    expect(execCalls[2].bind).toEqual(["rent_tenancies", '["t-1"]', "2027-01-02T11:00:00.000Z"]);
  });

  it("clears a specific tombstone by table and serialized key", async () => {
    const { db, execCalls } = createFakeDb();

    await clearTombstone(db, "budget_limits", ["bs-2083-09"]);

    expect(execCalls[0].sql).toContain("CREATE TABLE IF NOT EXISTS sync_tombstones");
    expect(execCalls[1].sql).toContain("DELETE FROM sync_tombstones");
    expect(execCalls[1].bind).toEqual(["budget_limits", '["bs-2083-09"]']);
  });

  it("lists tombstones and returns empty array when table does not exist yet", async () => {
    const empty = createFakeDb();
    expect(await listTombstones(empty.db)).toEqual([]);

    const populated = createFakeDb({
      [TOMBSTONES_TABLE_NAME]: [
        {
          table_name: "notes",
          row_key: '["n-1"]',
          deleted_at: "2027-01-02T10:00:00.000Z",
        },
      ],
    });
    expect(await listTombstones(populated.db)).toEqual([
      {
        table: "notes",
        key: '["n-1"]',
        deletedAt: "2027-01-02T10:00:00.000Z",
      },
    ]);
  });
});
