import { useEffect } from "react";

import { ensureGoogleAccessToken, isGoogleDriveConfigured } from "~/lib/sync/google-auth";

import {
  getLastCompletedSyncMs,
  LAST_SYNC_STORAGE_KEY,
  readSyncStorageItem,
  runGoogleDriveSync,
} from "../utils/google-drive-sync";

const AUTO_SYNC_THROTTLE_MS = 30_000;

/**
 * Runs throttled silent Google Drive sync across the workspace when the user
 * has previously connected Drive (on mount, tab focus, and network reconnect).
 */
export function useGoogleDriveAutoSync(): void {
  useEffect(() => {
    if (
      !isGoogleDriveConfigured() ||
      typeof window === "undefined" ||
      typeof document === "undefined"
    ) {
      return;
    }

    const attempt = async () => {
      if (!readSyncStorageItem(LAST_SYNC_STORAGE_KEY)) {
        return;
      }
      if (Date.now() - getLastCompletedSyncMs() < AUTO_SYNC_THROTTLE_MS) {
        return;
      }
      const token = await ensureGoogleAccessToken();
      if (!token) {
        return;
      }
      try {
        await runGoogleDriveSync(token);
      } catch {
        // Keep background sync quiet; Settings surfaces manual sync errors.
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        void attempt();
      }
    };
    const handleOnline = () => {
      void attempt();
    };

    void attempt();
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("online", handleOnline);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("online", handleOnline);
    };
  }, []);
}
