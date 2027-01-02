import type { SqlDatabase, SqlParam } from "./database";

export const TOMBSTONES_TABLE_NAME = "sync_tombstones";

export const CREATE_TOMBSTONES_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS sync_tombstones (
  table_name TEXT NOT NULL,
  row_key TEXT NOT NULL,
  deleted_at TEXT NOT NULL,
  PRIMARY KEY (table_name, row_key)
);
`;

export interface BackupTombstone {
  table: string;
  key: string;
  deletedAt: string;
}

interface TombstoneRow extends Record<string, unknown> {
  table_name: string;
  row_key: string;
  deleted_at: string;
}

export interface TombstoneEntry {
  tableName: string;
  primaryKeyValues: readonly SqlParam[];
}

export function serializeTombstoneKey(primaryKeyValues: readonly SqlParam[]): string {
  return JSON.stringify(primaryKeyValues.map((value) => value ?? null));
}

export async function recordTombstone(
  database: SqlDatabase,
  tableName: string,
  primaryKeyValues: readonly SqlParam[],
  deletedAt: string = new Date().toISOString(),
): Promise<void> {
  await database.exec(CREATE_TOMBSTONES_TABLE_SQL);
  await database.exec(
    `INSERT OR REPLACE INTO sync_tombstones (table_name, row_key, deleted_at)
     VALUES (?, ?, ?)`,
    [tableName, serializeTombstoneKey(primaryKeyValues), deletedAt],
  );
}

export async function recordTombstones(
  database: SqlDatabase,
  entries: readonly TombstoneEntry[],
  deletedAt: string = new Date().toISOString(),
): Promise<void> {
  if (entries.length === 0) {
    return;
  }
  await database.exec(CREATE_TOMBSTONES_TABLE_SQL);
  for (const entry of entries) {
    await database.exec(
      `INSERT OR REPLACE INTO sync_tombstones (table_name, row_key, deleted_at)
       VALUES (?, ?, ?)`,
      [entry.tableName, serializeTombstoneKey(entry.primaryKeyValues), deletedAt],
    );
  }
}

export async function clearTombstone(
  database: SqlDatabase,
  tableName: string,
  primaryKeyValues: readonly SqlParam[],
): Promise<void> {
  await database.exec(CREATE_TOMBSTONES_TABLE_SQL);
  await database.exec(`DELETE FROM sync_tombstones WHERE table_name = ? AND row_key = ?`, [
    tableName,
    serializeTombstoneKey(primaryKeyValues),
  ]);
}

export async function listTombstones(database: SqlDatabase): Promise<BackupTombstone[]> {
  const existing = await database.query<{ name: string }>(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?",
    [TOMBSTONES_TABLE_NAME],
  );
  if (existing.length === 0) {
    return [];
  }

  const rows = await database.query<TombstoneRow>(
    `SELECT table_name, row_key, deleted_at FROM sync_tombstones`,
  );
  return rows.map((row) => ({
    table: String(row.table_name),
    key: String(row.row_key),
    deletedAt: String(row.deleted_at),
  }));
}
