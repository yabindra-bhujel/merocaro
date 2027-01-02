import type { SqlDatabase, SqlParam } from "./database";
import {
  CREATE_TOMBSTONES_TABLE_SQL,
  listTombstones,
  TOMBSTONES_TABLE_NAME,
  type BackupTombstone,
} from "./tombstones";

export const BACKUP_FORMAT = "merocaro-backup";
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_BYTES = 25 * 1024 * 1024;

export interface BackupTableSpec {
  readonly name: string;
  readonly columns: readonly string[];
  readonly createSql: string;
}

export type BackupRow = Record<string, SqlParam>;

export interface MerocaroBackup {
  format: typeof BACKUP_FORMAT;
  version: typeof BACKUP_VERSION;
  exportedAt: string;
  tables: Record<string, BackupRow[]>;
  preferences?: Record<string, string>;
  tombstones?: BackupTombstone[];
}

export interface ImportBackupOptions {
  /**
   * When true (used by Drive sync), clears every backup table and sync
   * tombstones inside the same transaction before writing the merged snapshot.
   */
  replaceExisting?: boolean;
}

export interface BackupImportSummary {
  tablesRestored: number;
  rowsRestored: number;
}

export function splitSqlColumns(columnsSql: string): string[] {
  return columnsSql
    .split(",")
    .map((column) => column.trim())
    .filter(Boolean);
}

function isSqlParam(value: unknown): value is SqlParam {
  if (value === null || typeof value === "string") {
    return true;
  }
  return typeof value === "number" && Number.isFinite(value);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function buildBackupFilename(date: Date = new Date()): string {
  const isoDate = date.toISOString().slice(0, 10);
  return `merocaro-backup-${isoDate}.json`;
}

export function countBackupRows(backup: MerocaroBackup): number {
  let total = 0;
  for (const rows of Object.values(backup.tables)) {
    total += rows.length;
  }
  return total;
}

export async function exportBackup(
  database: SqlDatabase,
  tableSpecs: readonly BackupTableSpec[],
  preferences?: Record<string, string>,
): Promise<MerocaroBackup> {
  const existingRows = await database.query<{ name: string }>(
    "SELECT name FROM sqlite_master WHERE type = 'table'",
  );
  const existingTables = new Set(existingRows.map((row) => row.name));
  const tables: Record<string, BackupRow[]> = {};

  for (const spec of tableSpecs) {
    if (!existingTables.has(spec.name)) {
      tables[spec.name] = [];
      continue;
    }

    const columnsSql = spec.columns.join(", ");
    const rows = await database.query<BackupRow>(`SELECT ${columnsSql} FROM ${spec.name}`);
    tables[spec.name] = rows;
  }

  const tombstones = await listTombstones(database);

  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    tables,
    ...(preferences ? { preferences } : {}),
    ...(tombstones.length > 0 ? { tombstones } : {}),
  };
}

function normalizeRow(spec: BackupTableSpec, rawRow: unknown): BackupRow {
  if (!isPlainObject(rawRow)) {
    throw new Error(`Invalid row in table "${spec.name}".`);
  }

  const normalized: BackupRow = {};
  for (const col of spec.columns) {
    const value = rawRow[col];
    if (value === undefined) {
      normalized[col] = null;
      continue;
    }
    if (!isSqlParam(value)) {
      throw new Error(`Invalid value for "${spec.name}.${col}".`);
    }
    normalized[col] = value;
  }
  return normalized;
}

function parseTombstones(
  rawTombstones: unknown,
  specByName: ReadonlyMap<string, BackupTableSpec>,
): BackupTombstone[] | undefined {
  if (rawTombstones === undefined) {
    return undefined;
  }
  if (!Array.isArray(rawTombstones)) {
    throw new Error("Backup tombstones must be an array.");
  }

  const valid: BackupTombstone[] = [];
  for (const rawEntry of rawTombstones) {
    if (!isPlainObject(rawEntry)) {
      throw new Error("Invalid tombstone entry.");
    }
    const { table, key, deletedAt } = rawEntry;
    if (typeof table !== "string" || typeof key !== "string" || typeof deletedAt !== "string") {
      throw new Error("Invalid tombstone entry.");
    }
    if (!specByName.has(table) || !key || !deletedAt) {
      continue;
    }
    valid.push({ table, key, deletedAt });
  }

  return valid.length > 0 ? valid : undefined;
}

export function parseAndValidateBackup(
  rawJson: string,
  tableSpecs: readonly BackupTableSpec[],
): MerocaroBackup {
  if (rawJson.length > MAX_BACKUP_BYTES) {
    throw new Error("Backup file is too large.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error("Backup file is not valid JSON.");
  }

  if (!isPlainObject(parsed)) {
    throw new Error("Invalid backup file structure.");
  }
  if (parsed.format !== BACKUP_FORMAT) {
    throw new Error("Unsupported backup format.");
  }
  if (parsed.version !== BACKUP_VERSION) {
    throw new Error(`Unsupported backup version: ${String(parsed.version)}.`);
  }
  if (!isPlainObject(parsed.tables)) {
    throw new Error("Backup file is missing table data.");
  }

  const specByName = new Map<string, BackupTableSpec>(tableSpecs.map((spec) => [spec.name, spec]));
  const tables: Record<string, BackupRow[]> = {};
  for (const [tableName, rawRows] of Object.entries(parsed.tables)) {
    const spec = specByName.get(tableName);
    if (!spec) {
      continue;
    }
    if (!Array.isArray(rawRows)) {
      throw new Error(`Table "${tableName}" must be an array.`);
    }
    tables[spec.name] = rawRows.map((row) => normalizeRow(spec, row));
  }

  let preferences: Record<string, string> | undefined;
  if (isPlainObject(parsed.preferences)) {
    preferences = {};
    for (const [key, value] of Object.entries(parsed.preferences)) {
      if (typeof value === "string") {
        preferences[key] = value;
      }
    }
  }

  const tombstones = parseTombstones(parsed.tombstones, specByName);

  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt:
      typeof parsed.exportedAt === "string" ? parsed.exportedAt : new Date().toISOString(),
    tables,
    ...(preferences ? { preferences } : {}),
    ...(tombstones ? { tombstones } : {}),
  };
}

async function writeTombstones(
  database: SqlDatabase,
  tombstones: readonly BackupTombstone[],
  replaceExisting: boolean,
): Promise<void> {
  if (replaceExisting) {
    await database.exec(`DELETE FROM ${TOMBSTONES_TABLE_NAME}`);
  }
  for (const tombstone of tombstones) {
    await database.exec(
      `INSERT OR REPLACE INTO ${TOMBSTONES_TABLE_NAME} (table_name, row_key, deleted_at)
       VALUES (?, ?, ?)`,
      [tombstone.table, tombstone.key, tombstone.deletedAt],
    );
  }
}

export async function importBackup(
  database: SqlDatabase,
  tableSpecs: readonly BackupTableSpec[],
  backup: MerocaroBackup,
  options: ImportBackupOptions = {},
): Promise<BackupImportSummary> {
  const replaceExisting = Boolean(options.replaceExisting);
  const tombstones = backup.tombstones ?? [];

  for (const spec of tableSpecs) {
    await database.exec(spec.createSql);
  }
  if (replaceExisting || tombstones.length > 0) {
    await database.exec(CREATE_TOMBSTONES_TABLE_SQL);
  }

  let tablesRestored = 0;
  let rowsRestored = 0;

  await database.exec("BEGIN");
  try {
    for (const spec of tableSpecs) {
      if (replaceExisting) {
        await database.exec(`DELETE FROM ${spec.name}`);
      }

      const rows = backup.tables[spec.name];
      if (!rows || rows.length === 0) {
        continue;
      }

      const columnsSql = spec.columns.join(", ");
      const placeholders = spec.columns.map(() => "?").join(", ");
      const insertSql = `INSERT OR REPLACE INTO ${spec.name} (${columnsSql}) VALUES (${placeholders})`;

      for (const row of rows) {
        const bind = spec.columns.map((col) => row[col] ?? null);
        await database.exec(insertSql, bind);
        rowsRestored++;
      }
      tablesRestored++;
    }

    if (replaceExisting || tombstones.length > 0) {
      await writeTombstones(database, tombstones, replaceExisting);
    }

    await database.exec("COMMIT");
  } catch (error) {
    await database.exec("ROLLBACK").catch(() => {});
    throw error;
  }

  return { tablesRestored, rowsRestored };
}

export async function clearBackupTables(
  database: SqlDatabase,
  tableSpecs: readonly BackupTableSpec[],
): Promise<void> {
  const existingRows = await database.query<{ name: string }>(
    "SELECT name FROM sqlite_master WHERE type = 'table'",
  );
  const existingTables = new Set(existingRows.map((row) => row.name));

  for (const spec of tableSpecs) {
    if (!existingTables.has(spec.name)) {
      continue;
    }
    await database.exec(`DELETE FROM ${spec.name}`);
  }

  if (existingTables.has(TOMBSTONES_TABLE_NAME)) {
    await database.exec(`DELETE FROM ${TOMBSTONES_TABLE_NAME}`);
  }
}

export function downloadBackupFile(backup: MerocaroBackup): void {
  const json = JSON.stringify(backup, null, 2);
  const blob = new Blob([json], { type: "application/json;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = buildBackupFilename();
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
