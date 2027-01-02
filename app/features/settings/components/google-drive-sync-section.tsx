import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Cloud,
  ExternalLink,
  Folder,
  LogOut,
  RefreshCw,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "~/components/ui/button";
import {
  consumeGoogleOAuthCallbackFromUrl,
  ensureGoogleAccessToken,
  exchangeGoogleAuthCode,
  getCachedGoogleAccessToken,
  isGoogleDriveConfigured,
  logoutGoogleDrive,
  startGoogleOAuthRedirect,
} from "~/lib/sync/google-auth";
import {
  GOOGLE_DRIVE_FOLDER_NAME,
  GOOGLE_DRIVE_SYNC_FILENAME,
} from "~/lib/sync/google-drive-client";
import { cn } from "~/lib/utils";

import {
  FOLDER_URL_STORAGE_KEY,
  isSafeDriveUrl,
  LAST_SYNC_STORAGE_KEY,
  readSyncStorageItem,
  runGoogleDriveSync,
} from "../utils/google-drive-sync";

function formatSyncTime(iso: string | null): string | null {
  if (!iso) {
    return null;
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

interface SyncStatusMessage {
  tone: "default" | "error";
  text: string;
}

export function GoogleDriveSyncSection() {
  const configured = isGoogleDriveConfigured();

  const [connected, setConnected] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [folderUrl, setFolderUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<SyncStatusMessage | null>(null);
  const handledInitialSyncRef = useRef(false);

  const applyOutcome = useCallback(
    (outcome: { summaryText: string; lastSyncedAt: string; folderUrl: string | null }) => {
      setLastSyncedAt(outcome.lastSyncedAt);
      if (outcome.folderUrl) {
        setFolderUrl(outcome.folderUrl);
      }
      setStatus({ tone: "default", text: outcome.summaryText });
    },
    [],
  );

  useEffect(() => {
    if (handledInitialSyncRef.current) {
      return;
    }
    handledInitialSyncRef.current = true;

    queueMicrotask(() => {
      const storedLastSync = readSyncStorageItem(LAST_SYNC_STORAGE_KEY);
      const storedFolderUrl = readSyncStorageItem(FOLDER_URL_STORAGE_KEY);
      if (storedLastSync) {
        setLastSyncedAt(storedLastSync);
      }
      if (storedFolderUrl) {
        setFolderUrl(storedFolderUrl);
      }
      if (getCachedGoogleAccessToken()) {
        setConnected(true);
      }

      const callback = consumeGoogleOAuthCallbackFromUrl();
      if (!callback) {
        if (!getCachedGoogleAccessToken() && storedLastSync && configured) {
          void ensureGoogleAccessToken().then((token) => {
            if (token) {
              setConnected(true);
            }
          });
        }
        return;
      }

      if (callback.error || !callback.code) {
        setConnected(false);
        setStatus({
          tone: "error",
          text: callback.error ?? "Google sign-in did not return an authorization code.",
        });
        return;
      }

      setConnected(true);
      setIsSyncing(true);
      setStatus(null);
      void exchangeGoogleAuthCode(callback.code, callback.codeVerifier)
        .then((token) => runGoogleDriveSync(token))
        .then((outcome) => {
          applyOutcome(outcome);
        })
        .catch((err: unknown) => {
          setConnected(Boolean(getCachedGoogleAccessToken()));
          setStatus({
            tone: "error",
            text: err instanceof Error ? err.message : "Google Drive sync failed.",
          });
        })
        .finally(() => {
          setIsSyncing(false);
        });
    });
  }, [applyOutcome, configured]);

  async function handleConnect() {
    setStatus(null);
    try {
      await startGoogleOAuthRedirect("consent");
    } catch (err) {
      setStatus({
        tone: "error",
        text: err instanceof Error ? err.message : "Failed to start Google sign-in.",
      });
    }
  }

  async function handleSyncNow() {
    setIsSyncing(true);
    setStatus(null);
    try {
      const token = await ensureGoogleAccessToken();
      if (!token) {
        setConnected(false);
        await handleConnect();
        return;
      }
      setConnected(true);
      const outcome = await runGoogleDriveSync(token);
      applyOutcome(outcome);
    } catch (err) {
      setConnected(Boolean(getCachedGoogleAccessToken()));
      setStatus({
        tone: "error",
        text: err instanceof Error ? err.message : "Google Drive sync failed.",
      });
    } finally {
      setIsSyncing(false);
    }
  }

  async function handleDisconnect() {
    await logoutGoogleDrive();
    setConnected(false);
    setStatus({ tone: "default", text: "Disconnected Google Drive." });
  }

  const formattedTime = formatSyncTime(lastSyncedAt);
  const safeFolderUrl = isSafeDriveUrl(folderUrl) ? folderUrl : null;

  const badgeLabel = !configured
    ? "Setup required"
    : isSyncing
      ? "Syncing…"
      : connected
        ? "Connected"
        : "Not connected";

  const badgeToneClass = !configured
    ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400"
    : isSyncing
      ? "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-400"
      : connected
        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
        : "border-border bg-muted/40 text-muted-foreground";

  const dotToneClass = !configured
    ? "bg-amber-500"
    : isSyncing
      ? "animate-pulse bg-sky-500"
      : connected
        ? "bg-emerald-500"
        : "bg-muted-foreground/50";

  return (
    <section aria-labelledby="settings-gdrive-heading" className="flex flex-col gap-2">
      <h2
        id="settings-gdrive-heading"
        className="px-0.5 text-xs font-medium tracking-wider text-muted-foreground uppercase"
      >
        Google Drive Sync
      </h2>

      <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-sky-500/25 bg-sky-500/10 text-[#0066da] dark:text-[#66a8ff]">
              <Cloud className="size-4.5" aria-hidden="true" />
            </div>
            <div className="flex min-w-0 flex-col gap-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-foreground">Google Drive</span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium",
                    badgeToneClass,
                  )}
                >
                  <span aria-hidden="true" className={cn("size-1.5 rounded-full", dotToneClass)} />
                  {badgeLabel}
                </span>
              </div>
              <span className="text-xs text-muted-foreground">
                Sync local data across PC and phone using your Drive folder.
              </span>
            </div>
          </div>

          {configured ? (
            <div className="flex items-center gap-2">
              {connected ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isSyncing}
                    onClick={() => void handleDisconnect()}
                    className="gap-1.5 text-muted-foreground hover:border-destructive/40 hover:bg-destructive/5 hover:text-destructive"
                  >
                    <LogOut className="size-3.5" aria-hidden="true" />
                    Disconnect
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={isSyncing}
                    onClick={() => void handleSyncNow()}
                    className="gap-1.5 bg-[#0066da] text-white hover:bg-[#0057bd] dark:bg-[#2684fc] dark:text-neutral-950 dark:hover:bg-[#1a73e8]"
                  >
                    <RefreshCw
                      className={cn("size-3.5", isSyncing && "animate-spin")}
                      aria-hidden="true"
                    />
                    {isSyncing ? "Syncing…" : "Sync now"}
                  </Button>
                </>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  disabled={isSyncing}
                  onClick={() => void handleConnect()}
                  className="gap-1.5 bg-[#0066da] text-white hover:bg-[#0057bd] dark:bg-[#2684fc] dark:text-neutral-950 dark:hover:bg-[#1a73e8]"
                >
                  <Cloud className="size-3.5" aria-hidden="true" />
                  {isSyncing ? "Connecting…" : "Connect"}
                </Button>
              )}
            </div>
          ) : null}
        </div>

        <div className="flex flex-col gap-2 bg-muted/25 px-4 py-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Folder className="size-3.5 shrink-0 text-amber-500" aria-hidden="true" />
              <code className="font-mono text-foreground/90">
                {GOOGLE_DRIVE_FOLDER_NAME}/{GOOGLE_DRIVE_SYNC_FILENAME}
              </code>
            </span>
            {formattedTime ? (
              <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                <Clock className="size-3.5 shrink-0" aria-hidden="true" />
                Last synced: {formattedTime}
              </span>
            ) : null}
          </div>

          {safeFolderUrl ? (
            <a
              href={safeFolderUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-fit max-w-full items-center gap-1.5 font-mono text-[11px] break-all text-[#0066da] underline decoration-[#0066da]/40 underline-offset-2 transition-colors hover:decoration-[#0066da] dark:text-[#66a8ff] dark:decoration-[#66a8ff]/40 dark:hover:decoration-[#66a8ff]"
            >
              <span>{safeFolderUrl}</span>
              <ExternalLink className="size-3 shrink-0" aria-hidden="true" />
            </a>
          ) : null}

          {!configured ? (
            <p className="text-[11px] leading-relaxed text-amber-700 dark:text-amber-400">
              Set <code className="font-mono">VITE_GOOGLE_CLIENT_ID</code> in your environment to
              enable Google Drive sync (scope: <code className="font-mono">drive.file</code>).
            </p>
          ) : null}

          {status ? (
            <p
              role={status.tone === "error" ? "alert" : "status"}
              className={cn(
                "inline-flex items-center gap-1.5 text-[11px] leading-relaxed",
                status.tone === "error"
                  ? "text-destructive"
                  : "text-emerald-700 dark:text-emerald-400",
              )}
            >
              {status.tone === "error" ? (
                <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>{status.text}</span>
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
