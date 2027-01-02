import { exportBackup, importBackup, parseAndValidateBackup } from "~/lib/db/backup";
import { getLocalDatabase } from "~/lib/db/sqlite-client";
import { mergeBackupData } from "~/lib/sync/backup-merge";
import { clearCachedGoogleAccessToken } from "~/lib/sync/google-auth";
import {
  buildDriveFolderUrl,
  downloadSyncFile,
  DriveAuthError,
  findOrCreateSyncFolder,
  findSyncFile,
  GOOGLE_DRIVE_FOLDER_NAME,
  GOOGLE_DRIVE_SYNC_FILENAME,
  uploadSyncFile,
} from "~/lib/sync/google-drive-client";
import { notifyWorkspaceDataChanged } from "~/lib/workspace-events";

import { BACKUP_TABLE_SPECS } from "../data/backup-table-specs";
import { SYNC_TABLE_KEY_CONFIGS } from "../data/sync-table-configs";
import { readPreferencesSnapshot, restorePreferencesSnapshot } from "./preferences-snapshot";

export const LAST_SYNC_STORAGE_KEY = "merocaro.gdrive.lastSyncedAt";
export const FOLDER_URL_STORAGE_KEY = "merocaro.gdrive.folderUrl";

export interface GoogleDriveSyncOutcome {
  summaryText: string;
  lastSyncedAt: string;
  folderUrl: string | null;
}

let inFlightSyncPromise: Promise<GoogleDriveSyncOutcome> | null = null;
let lastCompletedSyncMs = 0;

export function getLastCompletedSyncMs(): number {
  return lastCompletedSyncMs;
}

export function readSyncStorageItem(key: string): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function saveSyncStorageItem(key: string, value: string): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage write errors.
  }
}

export function isSafeDriveUrl(url: string | null): url is string {
  return Boolean(url && url.startsWith("https://drive.google.com/"));
}

async function performSync(token: string): Promise<GoogleDriveSyncOutcome> {
  const db = getLocalDatabase();
  const localBackup = await exportBackup(db, BACKUP_TABLE_SPECS, readPreferencesSnapshot());
  const folder = await findOrCreateSyncFolder(token);
  const candidateFolderUrl = folder.webViewLink || buildDriveFolderUrl(folder.id);
  const safeFolderUrl = isSafeDriveUrl(candidateFolderUrl) ? candidateFolderUrl : null;
  if (safeFolderUrl) {
    saveSyncStorageItem(FOLDER_URL_STORAGE_KEY, safeFolderUrl);
  }

  const remoteFile = await findSyncFile(token, folder.id);
  let mergedBackup = localBackup;
  let summaryText: string;

  if (remoteFile) {
    const remoteJson = await downloadSyncFile(token, remoteFile.id);
    const remoteBackup = parseAndValidateBackup(remoteJson, BACKUP_TABLE_SPECS);
    const { merged, summary } = mergeBackupData(
      localBackup,
      remoteBackup,
      BACKUP_TABLE_SPECS,
      SYNC_TABLE_KEY_CONFIGS,
    );
    mergedBackup = merged;
    await importBackup(db, BACKUP_TABLE_SPECS, mergedBackup, { replaceExisting: true });
    restorePreferencesSnapshot(mergedBackup.preferences);
    notifyWorkspaceDataChanged();
    const deletedPart =
      summary.deletedFromRemote > 0 ? `, ${summary.deletedFromRemote} deleted` : "";
    summaryText = `Synced ${summary.totalRows} records (${summary.addedFromRemote} added, ${summary.updatedFromRemote} updated${deletedPart} from Drive).`;
  } else {
    let localCount = 0;
    for (const rows of Object.values(localBackup.tables)) {
      localCount += rows.length;
    }
    summaryText = `Uploaded ${localCount} ${localCount === 1 ? "record" : "records"} to ${GOOGLE_DRIVE_FOLDER_NAME}/${GOOGLE_DRIVE_SYNC_FILENAME}.`;
  }

  await uploadSyncFile(token, JSON.stringify(mergedBackup), folder.id, remoteFile?.id ?? null);
  const nowIso = new Date().toISOString();
  saveSyncStorageItem(LAST_SYNC_STORAGE_KEY, nowIso);
  lastCompletedSyncMs = Date.now();

  return {
    summaryText,
    lastSyncedAt: nowIso,
    folderUrl: safeFolderUrl,
  };
}

/**
 * Serializes Google Drive sync calls so background auto-sync and manual
 * `Sync now` never race against each other in the same tab.
 */
export function runGoogleDriveSync(token: string): Promise<GoogleDriveSyncOutcome> {
  if (inFlightSyncPromise) {
    return inFlightSyncPromise;
  }

  inFlightSyncPromise = performSync(token)
    .catch((err: unknown) => {
      if (err instanceof DriveAuthError) {
        clearCachedGoogleAccessToken();
      }
      throw err;
    })
    .finally(() => {
      inFlightSyncPromise = null;
    });

  return inFlightSyncPromise;
}
