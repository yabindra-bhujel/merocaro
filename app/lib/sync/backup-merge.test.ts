import { describe, expect, it } from "vitest";

import {
  BACKUP_FORMAT,
  BACKUP_VERSION,
  type BackupTableSpec,
  type MerocaroBackup,
} from "../db/backup";
import { mergeBackupData, type SyncTableKeyConfig } from "./backup-merge";

const TABLE_SPECS: readonly BackupTableSpec[] = [
  {
    name: "notes",
    columns: ["id", "title", "updated_at"],
    createSql:
      "CREATE TABLE IF NOT EXISTS notes (id TEXT PRIMARY KEY, title TEXT, updated_at TEXT)",
  },
  {
    name: "budget_recurring_logs",
    columns: ["recurring_id", "period_key", "entry_id"],
    createSql:
      "CREATE TABLE IF NOT EXISTS budget_recurring_logs (recurring_id TEXT, period_key TEXT, entry_id TEXT, PRIMARY KEY (recurring_id, period_key))",
  },
];

const KEY_CONFIGS: Record<string, SyncTableKeyConfig> = {
  notes: { primaryKey: ["id"], timestampColumn: "updated_at" },
  budget_recurring_logs: { primaryKey: ["recurring_id", "period_key"] },
};

function makeBackup(
  exportedAt: string,
  tables: MerocaroBackup["tables"],
  preferences?: Record<string, string>,
): MerocaroBackup {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt,
    tables,
    ...(preferences ? { preferences } : {}),
  };
}

describe("mergeBackupData", () => {
  it("keeps newer rows by updated_at and adds remote-only rows", () => {
    const local = makeBackup("2027-01-01T10:00:00.000Z", {
      notes: [
        { id: "n1", title: "Local Newer", updated_at: "2027-01-01T12:00:00.000Z" },
        { id: "n2", title: "Remote Newer (local)", updated_at: "2027-01-01T08:00:00.000Z" },
        { id: "n3", title: "Local Only", updated_at: "2027-01-01T09:00:00.000Z" },
      ],
    });
    const remote = makeBackup("2027-01-01T11:00:00.000Z", {
      notes: [
        { id: "n1", title: "Remote Older", updated_at: "2027-01-01T07:00:00.000Z" },
        { id: "n2", title: "Remote Newer", updated_at: "2027-01-01T13:00:00.000Z" },
        { id: "n4", title: "Remote Only", updated_at: "2027-01-01T10:30:00.000Z" },
      ],
    });

    const { merged, summary } = mergeBackupData(
      local,
      remote,
      TABLE_SPECS,
      KEY_CONFIGS,
      "2027-01-01T14:00:00.000Z",
    );

    expect(summary).toEqual({
      totalRows: 4,
      addedFromRemote: 1,
      updatedFromRemote: 1,
      keptLocal: 1,
    });
    expect(merged.exportedAt).toBe("2027-01-01T14:00:00.000Z");
    expect(merged.tables.notes).toEqual([
      { id: "n1", title: "Local Newer", updated_at: "2027-01-01T12:00:00.000Z" },
      { id: "n2", title: "Remote Newer", updated_at: "2027-01-01T13:00:00.000Z" },
      { id: "n3", title: "Local Only", updated_at: "2027-01-01T09:00:00.000Z" },
      { id: "n4", title: "Remote Only", updated_at: "2027-01-01T10:30:00.000Z" },
    ]);
  });

  it("handles composite primary keys and falls back to snapshot exportedAt", () => {
    const local = makeBackup("2027-01-01T08:00:00.000Z", {
      budget_recurring_logs: [{ recurring_id: "r1", period_key: "2083-09", entry_id: "old" }],
    });
    const remote = makeBackup("2027-01-01T12:00:00.000Z", {
      budget_recurring_logs: [
        { recurring_id: "r1", period_key: "2083-09", entry_id: "new" },
        { recurring_id: "r2", period_key: "2083-09", entry_id: "e2" },
      ],
    });

    const { merged, summary } = mergeBackupData(local, remote, TABLE_SPECS, KEY_CONFIGS);

    expect(summary.updatedFromRemote).toBe(1);
    expect(summary.addedFromRemote).toBe(1);
    expect(merged.tables.budget_recurring_logs).toEqual([
      { recurring_id: "r1", period_key: "2083-09", entry_id: "new" },
      { recurring_id: "r2", period_key: "2083-09", entry_id: "e2" },
    ]);
  });

  it("merges preferences using the newer snapshot for conflicts", () => {
    const local = makeBackup("2027-01-01T09:00:00.000Z", {}, { theme: "light", onlyLocal: "1" });
    const remote = makeBackup("2027-01-01T12:00:00.000Z", {}, { theme: "dark", onlyRemote: "2" });

    const { merged } = mergeBackupData(local, remote, TABLE_SPECS, KEY_CONFIGS);

    expect(merged.preferences).toEqual({
      theme: "dark",
      onlyLocal: "1",
      onlyRemote: "2",
    });
  });
});
