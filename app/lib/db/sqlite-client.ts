import type { SqlDatabase, SqlParam } from "./database";

export type DatabaseStorageMode = "unknown" | "opfs" | "memory";

interface PendingRequest {
  resolve: (value: Record<string, unknown>[] | undefined) => void;
  reject: (reason?: unknown) => void;
}

interface WorkerResponse {
  id: number;
  ok: boolean;
  rows?: Record<string, unknown>[];
  error?: string;
  storageMode?: "opfs" | "memory";
}

let sharedClient: SqlDatabase | null = null;
let currentStorageMode: DatabaseStorageMode = "unknown";
const storageModeListeners = new Set<() => void>();

function setDatabaseStorageMode(next: DatabaseStorageMode): void {
  if (currentStorageMode === next) {
    return;
  }
  currentStorageMode = next;
  for (const listener of storageModeListeners) {
    listener();
  }
}

export function getDatabaseStorageMode(): DatabaseStorageMode {
  return currentStorageMode;
}

export function subscribeToDatabaseStorageMode(listener: () => void): () => void {
  storageModeListeners.add(listener);
  return () => {
    storageModeListeners.delete(listener);
  };
}

function createWorkerClient(): SqlDatabase {
  let worker: Worker | null = null;
  let nextId = 1;
  const pending = new Map<number, PendingRequest>();

  function getWorker(): Worker {
    if (worker) {
      return worker;
    }

    worker = new Worker(new URL("./sqlite-worker.ts", import.meta.url), {
      type: "module",
    });

    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const response = event.data;
      if (response.storageMode === "opfs" || response.storageMode === "memory") {
        setDatabaseStorageMode(response.storageMode);
      }

      const entry = pending.get(response.id);
      if (!entry) {
        return;
      }

      pending.delete(response.id);

      if (response.ok) {
        entry.resolve(response.rows);
      } else {
        entry.reject(new Error(response.error ?? "Database error"));
      }
    };

    worker.onerror = (event) => {
      const error = new Error(event.message || "SQLite worker failed");
      for (const entry of pending.values()) {
        entry.reject(error);
      }
      pending.clear();
    };

    return worker;
  }

  function send(
    type: "exec" | "query",
    sql: string,
    bind?: SqlParam[],
  ): Promise<Record<string, unknown>[] | undefined> {
    const id = nextId++;
    const target = getWorker();

    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
      target.postMessage({ id, type, sql, bind });
    });
  }

  return {
    async exec(sql: string, bind?: SqlParam[]): Promise<void> {
      await send("exec", sql, bind);
    },

    async query<T extends Record<string, unknown>>(sql: string, bind?: SqlParam[]): Promise<T[]> {
      const rows = await send("query", sql, bind);
      return (rows ?? []) as T[];
    },
  };
}

export function getLocalDatabase(): SqlDatabase {
  if (!sharedClient) {
    sharedClient = createWorkerClient();
  }

  return sharedClient;
}
