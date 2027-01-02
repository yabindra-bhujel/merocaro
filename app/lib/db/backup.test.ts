import { describe, expect, it } from "vitest";

import {
  BACKUP_FORMAT,
  BACKUP_VERSION,
  buildBackupFilename,
  clearBackupTables,
  countBackupRows,
  exportBackup,
  importBackup,
  parseAndValidateBackup,
  splitSqlColumns,
  type BackupTableSpec,
} from "./backup";
import type { SqlDatabase, SqlParam } from "./database";

const TEST_SPECS: readonly BackupTableSpec[] = [
  {
    name: "notes",
    columns: ["id", "title", "content", "pinned", "created_at", "updated_at"],
    createSql: "CREATE TABLE IF NOT EXISTS notes (id TEXT PRIMARY KEY);",
  },
  {
    name: "budget_limits",
    columns: ["period_key", "amount"],
    createSql:
      "CREATE TABLE IF NOT EXISTS budget_limits (period_key TEXT PRIMARY KEY, amount REAL);",
  },
];

function createFakeBackupDb(
  existingTables: string[],
  tableData: Record<string, Record<string, unknown>[]> = {},
) {
  const execCalls: { sql: string; bind?: SqlParam[] }[] = [];

  const db: SqlDatabase = {
    async exec(sql, bind) {
      execCalls.push({ sql, bind });
    },
    query: (async (sql: string) => {
      if (sql.includes("sqlite_master")) {
        return existingTables.map((name) => ({ name }));
      }
      const match = /FROM\s+(\w+)/.exec(sql);
      return match ? (tableData[match[1]] ?? []) : [];
    }) as unknown as SqlDatabase["query"],
  };

  return { db, execCalls };
}

describe("backup", () => {
  it("splits comma-separated SQL column lists cleanly", () => {
    expect(splitSqlColumns("id, title , content,  pinned")).toEqual([
      "id",
      "title",
      "content",
      "pinned",
    ]);
  });

  it("exports existing tables and defaults missing tables to empty arrays", async () => {
    const { db } = createFakeBackupDb(["notes"], {
      notes: [
        {
          id: "n-1",
          title: "Hello",
          content: "World",
          pinned: 1,
          created_at: "2026-12-30T00:00:00Z",
          updated_at: "2026-12-30T00:00:00Z",
        },
      ],
    });

    const backup = await exportBackup(db, TEST_SPECS, { "slate.theme": "dark" });

    expect(backup.format).toBe(BACKUP_FORMAT);
    expect(backup.version).toBe(BACKUP_VERSION);
    expect(backup.tables.notes).toHaveLength(1);
    expect(backup.tables.budget_limits).toEqual([]);
    expect(backup.preferences).toEqual({ "slate.theme": "dark" });
    expect(countBackupRows(backup)).toBe(1);
  });

  it("validates backup format, version, JSON syntax, and row values", () => {
    expect(() => parseAndValidateBackup("not json", TEST_SPECS)).toThrow("valid JSON");
    expect(() =>
      parseAndValidateBackup(
        JSON.stringify({ format: "other", version: 1, tables: {} }),
        TEST_SPECS,
      ),
    ).toThrow("Unsupported backup format");
    expect(() =>
      parseAndValidateBackup(
        JSON.stringify({ format: BACKUP_FORMAT, version: 99, tables: {} }),
        TEST_SPECS,
      ),
    ).toThrow("Unsupported backup version");
    expect(() =>
      parseAndValidateBackup(
        JSON.stringify({
          format: BACKUP_FORMAT,
          version: 1,
          tables: { notes: [{ id: { nested: true } }] },
        }),
        TEST_SPECS,
      ),
    ).toThrow('Invalid value for "notes.id"');

    const valid = parseAndValidateBackup(
      JSON.stringify({
        format: BACKUP_FORMAT,
        version: 1,
        exportedAt: "2026-12-31T00:00:00Z",
        tables: {
          unknown_table: [{ foo: "bar" }],
          budget_limits: [{ period_key: "ad-2026-12", amount: 50000 }],
        },
        preferences: { "slate.theme": "dark", ignored: 123 },
      }),
      TEST_SPECS,
    );

    expect(valid.tables.budget_limits).toEqual([{ period_key: "ad-2026-12", amount: 50000 }]);
    expect(valid.tables).not.toHaveProperty("unknown_table");
    expect(valid.preferences).toEqual({ "slate.theme": "dark" });
  });

  it("imports rows with parameterized INSERT OR REPLACE after ensuring schemas", async () => {
    const { db, execCalls } = createFakeBackupDb([]);
    const backup = parseAndValidateBackup(
      JSON.stringify({
        format: BACKUP_FORMAT,
        version: 1,
        tables: {
          notes: [
            {
              id: "n-1",
              title: "Restored",
              content: "Body",
              pinned: 0,
              created_at: "2026-12-30T00:00:00Z",
              updated_at: "2026-12-30T00:00:00Z",
            },
          ],
          budget_limits: [{ period_key: "bs-2083-09", amount: 40000 }],
        },
      }),
      TEST_SPECS,
    );

    const summary = await importBackup(db, TEST_SPECS, backup);

    expect(summary).toEqual({ tablesRestored: 2, rowsRestored: 2 });
    const inserts = execCalls.filter((call) => call.sql.startsWith("INSERT OR REPLACE"));
    expect(inserts).toHaveLength(2);
    expect(inserts[0].sql).toContain("INTO notes");
    expect(inserts[0].bind).toEqual([
      "n-1",
      "Restored",
      "Body",
      0,
      "2026-12-30T00:00:00Z",
      "2026-12-30T00:00:00Z",
    ]);
    expect(execCalls[0].sql).toBe(TEST_SPECS[0].createSql);
    expect(execCalls.some((call) => call.sql === "BEGIN")).toBe(true);
    expect(execCalls.at(-1)?.sql).toBe("COMMIT");
    expect(inserts[1].sql).toContain("INTO budget_limits");
    expect(inserts[1].bind).toEqual(["bs-2083-09", 40000]);
  });

  it("rolls back transaction when an insert fails mid-import", async () => {
    const execCalls: string[] = [];
    const failingDb: SqlDatabase = {
      async exec(sql) {
        execCalls.push(sql);
        if (sql.startsWith("INSERT OR REPLACE INTO budget_limits")) {
          throw new Error("constraint failed");
        }
      },
      query: (async () => []) as unknown as SqlDatabase["query"],
    };

    const backup = parseAndValidateBackup(
      JSON.stringify({
        format: BACKUP_FORMAT,
        version: 1,
        tables: {
          notes: [{ id: "n-1", title: "A" }],
          budget_limits: [{ period_key: "ad-2026-12", amount: 100 }],
        },
      }),
      TEST_SPECS,
    );

    await expect(importBackup(failingDb, TEST_SPECS, backup)).rejects.toThrow("constraint failed");
    expect(execCalls).toContain("BEGIN");
    expect(execCalls).toContain("ROLLBACK");
    expect(execCalls).not.toContain("COMMIT");
  });

  it("builds a date-stamped JSON backup filename", () => {
    expect(buildBackupFilename(new Date("2026-12-31T05:00:00Z"))).toBe(
      "merocaro-backup-2026-12-31.json",
    );
  });

  it("clears only existing backup tables", async () => {
    const { db, execCalls } = createFakeBackupDb(["notes"]);

    await clearBackupTables(db, TEST_SPECS);

    expect(execCalls).toEqual([{ sql: "DELETE FROM notes", bind: undefined }]);
  });

  it("exports, validates, replaces, and clears sync tombstones", async () => {
    const { db } = createFakeBackupDb(["notes", "sync_tombstones"], {
      notes: [],
      sync_tombstones: [
        { table_name: "notes", row_key: '["n-deleted"]', deleted_at: "2027-01-02T10:00:00.000Z" },
      ],
    });

    const exported = await exportBackup(db, TEST_SPECS);
    expect(exported.tombstones).toEqual([
      { table: "notes", key: '["n-deleted"]', deletedAt: "2027-01-02T10:00:00.000Z" },
    ]);

    const parsed = parseAndValidateBackup(
      JSON.stringify({
        ...exported,
        tombstones: [
          ...(exported.tombstones ?? []),
          { table: "unknown_table", key: '["x"]', deletedAt: "2027-01-02T10:00:00.000Z" },
        ],
      }),
      TEST_SPECS,
    );
    expect(parsed.tombstones).toEqual([
      { table: "notes", key: '["n-deleted"]', deletedAt: "2027-01-02T10:00:00.000Z" },
    ]);

    expect(() =>
      parseAndValidateBackup(
        JSON.stringify({ format: BACKUP_FORMAT, version: 1, tables: {}, tombstones: "bad" }),
        TEST_SPECS,
      ),
    ).toThrow("tombstones must be an array");

    const { db: replaceDb, execCalls: replaceCalls } = createFakeBackupDb([]);
    await importBackup(replaceDb, TEST_SPECS, parsed, { replaceExisting: true });
    expect(replaceCalls.some((c) => c.sql === "DELETE FROM notes")).toBe(true);
    expect(replaceCalls.some((c) => c.sql === "DELETE FROM budget_limits")).toBe(true);
    expect(replaceCalls.some((c) => c.sql === "DELETE FROM sync_tombstones")).toBe(true);
    expect(
      replaceCalls.some(
        (c) =>
          c.sql.includes("INSERT OR REPLACE INTO sync_tombstones") &&
          c.bind?.[0] === "notes" &&
          c.bind?.[1] === '["n-deleted"]',
      ),
    ).toBe(true);

    const { db: clearDb, execCalls: clearCalls } = createFakeBackupDb(["notes", "sync_tombstones"]);
    await clearBackupTables(clearDb, TEST_SPECS);
    expect(clearCalls.map((c) => c.sql)).toEqual([
      "DELETE FROM notes",
      "DELETE FROM sync_tombstones",
    ]);
  });
});
