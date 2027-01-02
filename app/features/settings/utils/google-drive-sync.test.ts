import { beforeEach, describe, expect, it, vi } from "vitest";

import { BACKUP_FORMAT, BACKUP_VERSION, type MerocaroBackup } from "~/lib/db/backup";
import type { SqlDatabase, SqlParam } from "~/lib/db/database";
import type * as GoogleDriveClientModule from "~/lib/sync/google-drive-client";
import { WORKSPACE_DATA_CHANGE_EVENT } from "~/lib/workspace-events";

import { runGoogleDriveSync } from "./google-drive-sync";

const mockDrive = vi.hoisted(() => ({
  findOrCreateSyncFolder: vi.fn(),
  findSyncFile: vi.fn(),
  downloadSyncFile: vi.fn(),
  uploadSyncFile: vi.fn(),
}));

const mockDbRef = vi.hoisted(() => ({
  current: null as SqlDatabase | null,
}));

vi.mock("~/lib/db/sqlite-client", () => ({
  getLocalDatabase: () => {
    if (!mockDbRef.current) {
      throw new Error("mock db not initialized");
    }
    return mockDbRef.current;
  },
}));

vi.mock("~/lib/sync/google-drive-client", async (importOriginal) => {
  const actual = await importOriginal<typeof GoogleDriveClientModule>();
  return {
    ...actual,
    findOrCreateSyncFolder: mockDrive.findOrCreateSyncFolder,
    findSyncFile: mockDrive.findSyncFile,
    downloadSyncFile: mockDrive.downloadSyncFile,
    uploadSyncFile: mockDrive.uploadSyncFile,
  };
});

function createFakeSyncDb(tables: Record<string, Record<string, unknown>[]>): {
  db: SqlDatabase;
  execCalls: { sql: string; bind?: SqlParam[] }[];
} {
  const execCalls: { sql: string; bind?: SqlParam[] }[] = [];

  const db: SqlDatabase = {
    async exec(sql, bind) {
      execCalls.push({ sql, bind });
    },
    query: (async (sql: string) => {
      if (sql.includes("sqlite_master")) {
        return Object.keys(tables).map((name) => ({ name }));
      }
      const match = /FROM\s+(\w+)/.exec(sql);
      return match ? (tables[match[1]] ?? []) : [];
    }) as unknown as SqlDatabase["query"],
  };

  return { db, execCalls };
}

describe("runGoogleDriveSync", () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockDrive.findOrCreateSyncFolder.mockReset();
    mockDrive.findSyncFile.mockReset();
    mockDrive.downloadSyncFile.mockReset();
    mockDrive.uploadSyncFile.mockReset();

    mockDrive.findOrCreateSyncFolder.mockResolvedValue({
      id: "folder-1",
      webViewLink: "https://drive.google.com/drive/folders/folder-1",
    });
    mockDrive.uploadSyncFile.mockResolvedValue("file-1");
  });

  it("removes locally deleted rows from remote and remote-deleted rows from local DB", async () => {
    const { db, execCalls } = createFakeSyncDb({
      notes: [
        {
          id: "n-keep",
          title: "Keep",
          content: "",
          pinned: 0,
          created_at: "2027-01-01T00:00:00.000Z",
          updated_at: "2027-01-02T10:00:00.000Z",
        },
        {
          id: "n-del-remote",
          title: "Will be removed locally",
          content: "",
          pinned: 0,
          created_at: "2027-01-01T00:00:00.000Z",
          updated_at: "2027-01-02T09:00:00.000Z",
        },
      ],
      sync_tombstones: [
        {
          table_name: "notes",
          row_key: '["n-del-local"]',
          deleted_at: "2027-01-02T11:00:00.000Z",
        },
      ],
    });
    mockDbRef.current = db;

    const remoteBackup: MerocaroBackup = {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      exportedAt: "2027-01-02T12:00:00.000Z",
      tables: {
        notes: [
          {
            id: "n-keep",
            title: "Keep",
            content: "",
            pinned: 0,
            created_at: "2027-01-01T00:00:00.000Z",
            updated_at: "2027-01-02T10:00:00.000Z",
          },
          {
            id: "n-del-local",
            title: "Deleted on this device",
            content: "",
            pinned: 0,
            created_at: "2027-01-01T00:00:00.000Z",
            updated_at: "2027-01-02T08:00:00.000Z",
          },
        ],
      },
      tombstones: [
        {
          table: "notes",
          key: '["n-del-remote"]',
          deletedAt: "2027-01-02T11:30:00.000Z",
        },
      ],
    };

    mockDrive.findSyncFile.mockResolvedValue({ id: "file-1" });
    mockDrive.downloadSyncFile.mockResolvedValue(JSON.stringify(remoteBackup));

    const onWorkspaceChange = vi.fn();
    window.addEventListener(WORKSPACE_DATA_CHANGE_EVENT, onWorkspaceChange);

    const outcome = await runGoogleDriveSync("access-token");

    window.removeEventListener(WORKSPACE_DATA_CHANGE_EVENT, onWorkspaceChange);

    expect(outcome.summaryText).toContain("1 deleted");
    expect(onWorkspaceChange).toHaveBeenCalledTimes(1);

    // Local DB replaces table contents so remotely deleted rows are actually removed.
    expect(execCalls.some((c) => c.sql === "DELETE FROM notes")).toBe(true);
    const noteInserts = execCalls.filter((c) => c.sql.startsWith("INSERT OR REPLACE INTO notes"));
    expect(noteInserts).toHaveLength(1);
    expect(noteInserts[0].bind?.[0]).toBe("n-keep");

    // Uploaded payload keeps only surviving rows plus merged tombstones.
    const uploadedJson = mockDrive.uploadSyncFile.mock.calls[0]?.[1] as string;
    const uploaded = JSON.parse(uploadedJson) as MerocaroBackup;
    expect(uploaded.tables.notes?.map((r) => r.id)).toEqual(["n-keep"]);
    expect(uploaded.tombstones).toHaveLength(2);
  });
});
