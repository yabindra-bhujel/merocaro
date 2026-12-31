import { Download, FileJson, HardDrive, ShieldCheck, Upload } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent } from "react";

import { Button } from "~/components/ui/button";
import {
  countBackupRows,
  downloadBackupFile,
  exportBackup,
  importBackup,
  parseAndValidateBackup,
} from "~/lib/db/backup";
import { getLocalDatabase } from "~/lib/db/sqlite-client";
import {
  getStoragePersistenceState,
  requestPersistentStorage,
  type StoragePersistenceState,
} from "~/lib/db/storage-persistence";

import { BACKUP_TABLE_SPECS } from "../data/backup-table-specs";
import { CALENDAR_SYSTEM_STORAGE_KEY } from "~/lib/nepali-date";
import {
  CALENDAR_VIEW_STORAGE_KEY,
  HIDDEN_NAV_STORAGE_KEY,
  notifyPreferencesChanged,
  NUMBER_FORMAT_STORAGE_KEY,
  THEME_STORAGE_KEY,
} from "~/lib/preferences";
import { cn } from "~/lib/utils";

const ALLOWED_PREFERENCE_KEYS = [
  THEME_STORAGE_KEY,
  HIDDEN_NAV_STORAGE_KEY,
  NUMBER_FORMAT_STORAGE_KEY,
  CALENDAR_SYSTEM_STORAGE_KEY,
  CALENDAR_VIEW_STORAGE_KEY,
] as const;

function readPreferencesSnapshot(): Record<string, string> {
  const snapshot: Record<string, string> = {};
  if (typeof window === "undefined") {
    return snapshot;
  }

  for (const key of ALLOWED_PREFERENCE_KEYS) {
    try {
      const value = window.localStorage.getItem(key);
      if (value !== null) {
        snapshot[key] = value;
      }
    } catch {
      // Ignore storage read errors.
    }
  }
  return snapshot;
}

function restorePreferencesSnapshot(preferences: Record<string, string> | undefined): void {
  if (!preferences || typeof window === "undefined") {
    return;
  }

  let changed = false;
  for (const key of ALLOWED_PREFERENCE_KEYS) {
    const value = preferences[key];
    if (typeof value !== "string") {
      continue;
    }
    try {
      window.localStorage.setItem(key, value);
      changed = true;
    } catch {
      // Ignore storage write errors.
    }
  }

  if (changed) {
    notifyPreferencesChanged();
  }
}

interface StatusMessage {
  tone: "default" | "error";
  text: string;
}

export function DataBackupSection() {
  const [persistence, setPersistence] = useState<StoragePersistenceState>("unsupported");
  const [isBusy, setIsBusy] = useState(false);
  const [persistenceMessage, setPersistenceMessage] = useState<string | null>(null);
  const [backupStatus, setBackupStatus] = useState<StatusMessage | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    void getStoragePersistenceState().then((state) => {
      if (active) {
        setPersistence(state);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  async function handleEnablePersistence() {
    setPersistenceMessage(null);
    const next = await requestPersistentStorage();
    setPersistence(next);
    if (next === "granted") {
      setPersistenceMessage("Enabled. Browser won't auto-delete local data under low disk space.");
    } else if (next === "denied") {
      setPersistenceMessage(
        "Declined by browser. Bookmark or install the app to improve chances, or keep JSON backups.",
      );
    }
  }

  async function handleExport() {
    setIsBusy(true);
    setBackupStatus(null);
    try {
      const backup = await exportBackup(
        getLocalDatabase(),
        BACKUP_TABLE_SPECS,
        readPreferencesSnapshot(),
      );
      downloadBackupFile(backup);
      const count = countBackupRows(backup);
      setBackupStatus({
        tone: "default",
        text: `Exported ${count} ${count === 1 ? "record" : "records"}.`,
      });
    } catch (err) {
      setBackupStatus({
        tone: "error",
        text: err instanceof Error ? err.message : "Failed to export backup.",
      });
    } finally {
      setIsBusy(false);
    }
  }

  async function handleImportChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }

    setIsBusy(true);
    setBackupStatus(null);
    try {
      const text = await file.text();
      const backup = parseAndValidateBackup(text, BACKUP_TABLE_SPECS);
      const summary = await importBackup(getLocalDatabase(), BACKUP_TABLE_SPECS, backup);
      restorePreferencesSnapshot(backup.preferences);
      setBackupStatus({
        tone: "default",
        text: `Restored ${summary.rowsRestored} ${summary.rowsRestored === 1 ? "record" : "records"}.`,
      });
    } catch (err) {
      setBackupStatus({
        tone: "error",
        text: err instanceof Error ? err.message : "Failed to import backup.",
      });
    } finally {
      setIsBusy(false);
    }
  }

  const persistenceLabel =
    persistence === "granted"
      ? "Protected"
      : persistence === "denied"
        ? "Not granted"
        : persistence === "prompt"
          ? "Off"
          : "Unavailable";

  return (
    <section aria-labelledby="settings-data-heading" className="flex flex-col gap-2">
      <h2
        id="settings-data-heading"
        className="px-0.5 text-xs font-medium tracking-wider text-muted-foreground uppercase"
      >
        Data & Backup
      </h2>

      <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
        <div className="flex flex-col gap-2 px-4 py-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              {persistence === "granted" ? (
                <ShieldCheck
                  className="mt-0.5 size-4 shrink-0 text-foreground"
                  aria-hidden="true"
                />
              ) : (
                <HardDrive
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
              )}
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-foreground">Persistent storage</span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-2 py-0.5 text-[11px] font-medium",
                      persistence === "granted" ? "text-foreground" : "text-muted-foreground",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "size-1.5 rounded-full",
                        persistence === "granted" ? "bg-foreground" : "bg-muted-foreground/50",
                      )}
                    />
                    {persistenceLabel}
                  </span>
                </div>
                <span className="text-xs text-muted-foreground">
                  Prevent automatic eviction under low disk space.
                </span>
              </div>
            </div>

            {persistence === "prompt" || persistence === "denied" ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handleEnablePersistence()}
              >
                {persistence === "denied" ? "Retry" : "Enable"}
              </Button>
            ) : null}
          </div>

          {persistenceMessage ? (
            <p role="status" className="pl-7 text-[11px] leading-relaxed text-muted-foreground">
              {persistenceMessage}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-2 px-4 py-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <FileJson
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-medium text-foreground">Local backup</span>
                <span className="text-xs text-muted-foreground">
                  Export or restore all local data as a JSON file.
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                aria-label="Import backup file"
                className="hidden"
                onChange={(e) => void handleImportChange(e)}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isBusy}
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="size-3.5" aria-hidden="true" />
                Import
              </Button>
              <Button type="button" size="sm" disabled={isBusy} onClick={() => void handleExport()}>
                <Download className="size-3.5" aria-hidden="true" />
                Export
              </Button>
            </div>
          </div>

          {backupStatus ? (
            <p
              role={backupStatus.tone === "error" ? "alert" : "status"}
              className={cn(
                "pl-7 text-[11px] leading-relaxed",
                backupStatus.tone === "error" ? "text-destructive" : "text-muted-foreground",
              )}
            >
              {backupStatus.text}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
