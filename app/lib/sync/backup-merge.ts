import {
  BACKUP_FORMAT,
  BACKUP_VERSION,
  type BackupRow,
  type BackupTableSpec,
  type MerocaroBackup,
} from "~/lib/db/backup";

export interface SyncTableKeyConfig {
  readonly primaryKey: readonly string[];
  readonly timestampColumn?: string;
}

export interface BackupMergeSummary {
  totalRows: number;
  addedFromRemote: number;
  updatedFromRemote: number;
  keptLocal: number;
}

export interface BackupMergeResult {
  merged: MerocaroBackup;
  summary: BackupMergeSummary;
}

function buildRowKey(row: BackupRow, primaryKey: readonly string[]): string {
  return JSON.stringify(primaryKey.map((column) => row[column] ?? null));
}

function parseTimestamp(value: unknown): number {
  if (typeof value !== "string" || value.length === 0) {
    return 0;
  }
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : 0;
}

function pickWinningRow(
  localRow: BackupRow,
  remoteRow: BackupRow,
  timestampColumn: string | undefined,
  localExportedMs: number,
  remoteExportedMs: number,
): "local" | "remote" {
  const localMs = timestampColumn ? parseTimestamp(localRow[timestampColumn]) : localExportedMs;
  const remoteMs = timestampColumn ? parseTimestamp(remoteRow[timestampColumn]) : remoteExportedMs;
  return remoteMs > localMs ? "remote" : "local";
}

function mergePreferences(
  local: MerocaroBackup,
  remote: MerocaroBackup,
): Record<string, string> | undefined {
  if (!local.preferences && !remote.preferences) {
    return undefined;
  }

  const localMs = parseTimestamp(local.exportedAt);
  const remoteMs = parseTimestamp(remote.exportedAt);

  if (remoteMs > localMs) {
    return { ...local.preferences, ...remote.preferences };
  }
  return { ...remote.preferences, ...local.preferences };
}

/**
 * Merges two local-first backups record-by-record using Last-Write-Wins (LWW).
 * When a table has no row-level timestamp column, the newer backup snapshot wins.
 */
export function mergeBackupData(
  local: MerocaroBackup,
  remote: MerocaroBackup,
  tableSpecs: readonly BackupTableSpec[],
  keyConfigs: Record<string, SyncTableKeyConfig>,
  nowIso: string = new Date().toISOString(),
): BackupMergeResult {
  const localExportedMs = parseTimestamp(local.exportedAt);
  const remoteExportedMs = parseTimestamp(remote.exportedAt);
  const mergedTables: Record<string, BackupRow[]> = {};
  const summary: BackupMergeSummary = {
    totalRows: 0,
    addedFromRemote: 0,
    updatedFromRemote: 0,
    keptLocal: 0,
  };

  for (const spec of tableSpecs) {
    const config = keyConfigs[spec.name] ?? { primaryKey: ["id"], timestampColumn: "updated_at" };
    const localRows = local.tables[spec.name] ?? [];
    const remoteRows = remote.tables[spec.name] ?? [];

    const rowMap = new Map<string, BackupRow>();
    for (const row of localRows) {
      rowMap.set(buildRowKey(row, config.primaryKey), row);
    }

    for (const remoteRow of remoteRows) {
      const key = buildRowKey(remoteRow, config.primaryKey);
      const existing = rowMap.get(key);
      if (!existing) {
        rowMap.set(key, remoteRow);
        summary.addedFromRemote++;
        continue;
      }

      const winner = pickWinningRow(
        existing,
        remoteRow,
        config.timestampColumn,
        localExportedMs,
        remoteExportedMs,
      );
      if (winner === "remote") {
        rowMap.set(key, remoteRow);
        summary.updatedFromRemote++;
      } else {
        summary.keptLocal++;
      }
    }

    const combined = [...rowMap.values()];
    mergedTables[spec.name] = combined;
    summary.totalRows += combined.length;
  }

  const preferences = mergePreferences(local, remote);
  return {
    merged: {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      exportedAt: nowIso,
      tables: mergedTables,
      ...(preferences ? { preferences } : {}),
    },
    summary,
  };
}
