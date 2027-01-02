import { Download, FileJson, HardDrive, ShieldCheck, Trash2, Upload } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent } from "react";

import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import {
  clearBackupTables,
  countBackupRows,
  downloadBackupFile,
  exportBackup,
  importBackup,
  MAX_BACKUP_BYTES,
  parseAndValidateBackup,
} from "~/lib/db/backup";
import { getLocalDatabase } from "~/lib/db/sqlite-client";
import {
  getStoragePersistenceState,
  requestPersistentStorage,
  type StoragePersistenceState,
} from "~/lib/db/storage-persistence";
import { notifyWorkspaceDataChanged } from "~/lib/workspace-events";

import { BACKUP_TABLE_SPECS } from "../data/backup-table-specs";
import { readPreferencesSnapshot, restorePreferencesSnapshot } from "../utils/preferences-snapshot";
import { FOLDER_URL_STORAGE_KEY, LAST_SYNC_STORAGE_KEY } from "../utils/google-drive-sync";
import { cn } from "~/lib/utils";

interface StatusMessage {
  tone: "default" | "error";
  text: string;
}

export function DataBackupSection() {
  const [persistence, setPersistence] = useState<StoragePersistenceState>("unsupported");
  const [isBusy, setIsBusy] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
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
      if (file.size > MAX_BACKUP_BYTES) {
        throw new Error("Backup file is too large (max 25 MB).");
      }
      const text = await file.text();
      const backup = parseAndValidateBackup(text, BACKUP_TABLE_SPECS);
      const summary = await importBackup(getLocalDatabase(), BACKUP_TABLE_SPECS, backup);
      restorePreferencesSnapshot(backup.preferences);
      notifyWorkspaceDataChanged();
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

  async function handleConfirmClearLocalData() {
    setIsBusy(true);
    setBackupStatus(null);
    try {
      await clearBackupTables(getLocalDatabase(), BACKUP_TABLE_SPECS);
      if (typeof window !== "undefined") {
        try {
          window.localStorage.removeItem(LAST_SYNC_STORAGE_KEY);
          window.localStorage.removeItem(FOLDER_URL_STORAGE_KEY);
        } catch {
          // Ignore storage removal errors.
        }
      }
      notifyWorkspaceDataChanged();
      setConfirmClearOpen(false);
      setBackupStatus({
        tone: "default",
        text: "All local data deleted on this device.",
      });
    } catch (err) {
      setBackupStatus({
        tone: "error",
        text: err instanceof Error ? err.message : "Failed to clear local data.",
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

        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
          <div className="flex items-start gap-3">
            <Trash2 className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-medium text-foreground">Clear local data</span>
              <span className="text-xs text-muted-foreground">
                Delete all saved records on this device.
              </span>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isBusy}
            onClick={() => setConfirmClearOpen(true)}
            className="gap-1.5 border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
            Delete all
          </Button>
        </div>
      </div>

      <Dialog
        open={confirmClearOpen}
        onOpenChange={(open) => {
          if (!open && !isBusy) {
            setConfirmClearOpen(false);
          }
        }}
      >
        <DialogContent showCloseButton={false} className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete all local data?</DialogTitle>
            <DialogDescription>
              This permanently deletes all saved local data on this device. Export a JSON backup
              first if you need a copy.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isBusy}
              onClick={() => setConfirmClearOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={isBusy}
              onClick={() => void handleConfirmClearLocalData()}
            >
              {isBusy ? "Deleting…" : "Delete all"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
