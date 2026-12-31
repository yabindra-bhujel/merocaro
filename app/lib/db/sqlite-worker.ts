/// <reference lib="webworker" />

import sqlite3InitModule, { type Database } from "@sqlite.org/sqlite-wasm";

const DATABASE_FILENAME = "/slate.sqlite3";

type SqlParam = string | number | null;
type StorageMode = "opfs" | "memory";

type WorkerRequest =
  | { id: number; type: "exec"; sql: string; bind?: SqlParam[] }
  | { id: number; type: "query"; sql: string; bind?: SqlParam[] };

type WorkerResponse =
  | { id: number; ok: true; rows?: Record<string, unknown>[]; storageMode: StorageMode }
  | { id: number; ok: false; error: string; storageMode: StorageMode };

let dbPromise: Promise<Database> | null = null;
let storageMode: StorageMode = "memory";

async function openDatabase(): Promise<Database> {
  const sqlite3 = await sqlite3InitModule();

  if (sqlite3.oo1.OpfsDb) {
    try {
      const db = new sqlite3.oo1.OpfsDb(DATABASE_FILENAME);
      storageMode = "opfs";
      return db;
    } catch {
      // Fall back to in-memory DB if OPFS handle cannot be acquired.
    }
  }

  storageMode = "memory";
  return new sqlite3.oo1.DB(DATABASE_FILENAME, "ct");
}

function getDatabase(): Promise<Database> {
  if (!dbPromise) {
    dbPromise = openDatabase();
  }

  return dbPromise;
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const message = event.data;

  try {
    const db = await getDatabase();

    if (message.type === "exec") {
      db.exec({ sql: message.sql, bind: message.bind });
      const response: WorkerResponse = { id: message.id, ok: true, storageMode };
      self.postMessage(response);
      return;
    }

    const rows = db.exec({
      sql: message.sql,
      bind: message.bind,
      rowMode: "object",
      returnValue: "resultRows",
    }) as Record<string, unknown>[];

    const response: WorkerResponse = { id: message.id, ok: true, rows, storageMode };
    self.postMessage(response);
  } catch (error) {
    const response: WorkerResponse = {
      id: message.id,
      ok: false,
      error: error instanceof Error ? error.message : String(error),
      storageMode,
    };
    self.postMessage(response);
  }
};
