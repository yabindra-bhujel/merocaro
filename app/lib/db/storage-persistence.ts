export type StoragePersistenceState = "granted" | "prompt" | "denied" | "unsupported";

function hasStorageApi(): boolean {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.storage !== "undefined" &&
    typeof navigator.storage.persisted === "function" &&
    typeof navigator.storage.persist === "function"
  );
}

/**
 * Checks whether the browser has granted persistent storage so local SQLite
 * OPFS data is protected from automatic eviction under disk pressure.
 */
export async function getStoragePersistenceState(): Promise<StoragePersistenceState> {
  if (!hasStorageApi()) {
    return "unsupported";
  }

  try {
    const persisted = await navigator.storage.persisted();
    return persisted ? "granted" : "prompt";
  } catch {
    return "unsupported";
  }
}

/**
 * Requests persistent storage from the browser. Note that manual "Clear site
 * data" actions by the user still clear OPFS, so pair this with file backups.
 */
export async function requestPersistentStorage(): Promise<StoragePersistenceState> {
  if (!hasStorageApi()) {
    return "unsupported";
  }

  try {
    const granted = await navigator.storage.persist();
    return granted ? "granted" : "denied";
  } catch {
    return "unsupported";
  }
}
