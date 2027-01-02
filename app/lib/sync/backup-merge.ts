import {
  BACKUP_FORMAT,
  BACKUP_VERSION,
  type BackupRow,
  type BackupTableSpec,
  type MerocaroBackup,
} from "~/lib/db/backup";
import type { BackupTombstone } from "~/lib/db/tombstones";

export const TOMBSTONE_TTL_DAYS = 90;
const TOMBSTONE_TTL_MS = TOMBSTONE_TTL_DAYS * 24 * 60 * 60 * 1000;

export interface SyncTableKeyConfig {
  readonly primaryKey: readonly string[];
  readonly timestampColumn?: string;
}

export interface BackupMergeSummary {
  totalRows: number;
  addedFromRemote: number;
  updatedFromRemote: number;
  keptLocal: number;
  deletedFromRemote: number;
}

export interface BackupMergeResult {
  merged: MerocaroBackup;
  summary: BackupMergeSummary;
}

interface TableRowEntry {
  row: BackupRow;
  ms: number;
}

type RowResolution =
  | { outcome: "deleted"; removedLocal: boolean }
  | { outcome: "added"; row: BackupRow }
  | { outcome: "updated"; row: BackupRow }
  | { outcome: "kept"; row: BackupRow }
  | { outcome: "local-only"; row: BackupRow };

function buildRowKey(row: BackupRow, primaryKey: readonly string[]): string {
  return JSON.stringify(primaryKey.map((column) => row[column] ?? null));
}

function buildTombstoneMapKey(table: string, rowKey: string): string {
  return `${table}\0${rowKey}`;
}

function parseTimestamp(value: unknown): number {
  if (typeof value !== "string" || value.length === 0) {
    return 0;
  }
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : 0;
}

function getRowTimestampMs(
  row: BackupRow,
  timestampColumn: string | undefined,
  fallbackExportedMs: number,
): number {
  return timestampColumn ? parseTimestamp(row[timestampColumn]) : fallbackExportedMs;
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

function mergeTombstones(
  local: readonly BackupTombstone[] | undefined,
  remote: readonly BackupTombstone[] | undefined,
  allowedTables: ReadonlySet<string>,
  nowMs: number,
): Map<string, BackupTombstone> {
  const combined = new Map<string, BackupTombstone>();

  for (const entry of [...(local ?? []), ...(remote ?? [])]) {
    if (!allowedTables.has(entry.table)) {
      continue;
    }
    const deletedMs = parseTimestamp(entry.deletedAt);
    if (deletedMs <= 0) {
      continue;
    }
    if (nowMs > 0 && nowMs - deletedMs > TOMBSTONE_TTL_MS) {
      continue;
    }

    const mapKey = buildTombstoneMapKey(entry.table, entry.key);
    const existing = combined.get(mapKey);
    if (!existing || deletedMs > parseTimestamp(existing.deletedAt)) {
      combined.set(mapKey, entry);
    }
  }

  return combined;
}

function indexTableRows(
  rows: readonly BackupRow[],
  config: SyncTableKeyConfig,
  exportedMs: number,
): Map<string, TableRowEntry> {
  const indexed = new Map<string, TableRowEntry>();
  for (const row of rows) {
    indexed.set(buildRowKey(row, config.primaryKey), {
      row,
      ms: getRowTimestampMs(row, config.timestampColumn, exportedMs),
    });
  }
  return indexed;
}

function resolveRow(
  localEntry: TableRowEntry | undefined,
  remoteEntry: TableRowEntry | undefined,
  tombstoneMs: number,
): RowResolution {
  if (!localEntry && !remoteEntry) {
    return { outcome: "deleted", removedLocal: false };
  }

  const winnerIsRemote =
    !localEntry || (remoteEntry !== undefined && remoteEntry.ms > localEntry.ms);
  const winner = winnerIsRemote ? remoteEntry : localEntry;
  if (!winner) {
    return { outcome: "deleted", removedLocal: false };
  }

  if (tombstoneMs >= 0 && tombstoneMs >= winner.ms) {
    return { outcome: "deleted", removedLocal: Boolean(localEntry) };
  }

  if (!localEntry) {
    return { outcome: "added", row: winner.row };
  }
  if (!remoteEntry) {
    return { outcome: "local-only", row: winner.row };
  }
  return winnerIsRemote
    ? { outcome: "updated", row: winner.row }
    : { outcome: "kept", row: winner.row };
}

function mergeTableRows(
  spec: BackupTableSpec,
  config: SyncTableKeyConfig,
  localRows: readonly BackupRow[],
  remoteRows: readonly BackupRow[],
  localExportedMs: number,
  remoteExportedMs: number,
  tombstoneMap: Map<string, BackupTombstone>,
  summary: BackupMergeSummary,
): BackupRow[] {
  const localMap = indexTableRows(localRows, config, localExportedMs);
  const remoteMap = indexTableRows(remoteRows, config, remoteExportedMs);
  const allKeys = new Set([...localMap.keys(), ...remoteMap.keys()]);
  const mergedRows: BackupRow[] = [];

  for (const key of allKeys) {
    const tombMapKey = buildTombstoneMapKey(spec.name, key);
    const tombstone = tombstoneMap.get(tombMapKey);
    const tombstoneMs = tombstone ? parseTimestamp(tombstone.deletedAt) : -1;
    const resolved = resolveRow(localMap.get(key), remoteMap.get(key), tombstoneMs);

    if (resolved.outcome === "deleted") {
      if (resolved.removedLocal) {
        summary.deletedFromRemote++;
      }
      continue;
    }

    if (tombstone) {
      tombstoneMap.delete(tombMapKey);
    }

    mergedRows.push(resolved.row);
    if (resolved.outcome === "added") {
      summary.addedFromRemote++;
    } else if (resolved.outcome === "updated") {
      summary.updatedFromRemote++;
    } else if (resolved.outcome === "kept") {
      summary.keptLocal++;
    }
  }

  return mergedRows;
}

/**
 * Merges two local-first backups record-by-record using Last-Write-Wins (LWW)
 * with deletion tombstones so deletions propagate across devices instead of
 * resurrecting from stale snapshots.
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
  const nowMs = parseTimestamp(nowIso);
  const allowedTables = new Set(tableSpecs.map((spec) => spec.name));
  const tombstoneMap = mergeTombstones(local.tombstones, remote.tombstones, allowedTables, nowMs);

  const mergedTables: Record<string, BackupRow[]> = {};
  const summary: BackupMergeSummary = {
    totalRows: 0,
    addedFromRemote: 0,
    updatedFromRemote: 0,
    keptLocal: 0,
    deletedFromRemote: 0,
  };

  for (const spec of tableSpecs) {
    const config = keyConfigs[spec.name] ?? { primaryKey: ["id"], timestampColumn: "updated_at" };
    const mergedRows = mergeTableRows(
      spec,
      config,
      local.tables[spec.name] ?? [],
      remote.tables[spec.name] ?? [],
      localExportedMs,
      remoteExportedMs,
      tombstoneMap,
      summary,
    );
    mergedTables[spec.name] = mergedRows;
    summary.totalRows += mergedRows.length;
  }

  const preferences = mergePreferences(local, remote);
  const tombstones = [...tombstoneMap.values()];

  return {
    merged: {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      exportedAt: nowIso,
      tables: mergedTables,
      ...(preferences ? { preferences } : {}),
      ...(tombstones.length > 0 ? { tombstones } : {}),
    },
    summary,
  };
}
