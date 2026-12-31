import { afterEach, describe, expect, it, vi } from "vitest";

class FakeWorker {
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  lastMessage: { id: number; type: string; sql: string; bind?: unknown[] } | null = null;

  postMessage(message: { id: number; type: string; sql: string; bind?: unknown[] }) {
    this.lastMessage = message;
  }

  emitSuccess(id: number, rows?: Record<string, unknown>[], storageMode?: "opfs" | "memory") {
    this.onmessage?.({ data: { id, ok: true, rows, storageMode } } as MessageEvent);
  }

  emitError(id: number, error: string) {
    this.onmessage?.({ data: { id, ok: false, error } } as MessageEvent);
  }

  emitWorkerFailure(message: string) {
    this.onerror?.({ message } as ErrorEvent);
  }
}

describe("sqlite-client", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it("handles exec, query, response errors, and worker failures", async () => {
    const instances: FakeWorker[] = [];
    vi.stubGlobal(
      "Worker",
      class extends FakeWorker {
        constructor() {
          super();
          instances.push(this);
        }
      },
    );

    const { getLocalDatabase } = await import("./sqlite-client");
    const db = getLocalDatabase();
    expect(getLocalDatabase()).toBe(db); // singleton

    const execPromise = db.exec("CREATE TABLE test (id TEXT)", []);
    const worker = instances[0];
    expect(worker.lastMessage?.type).toBe("exec");
    worker.emitSuccess(worker.lastMessage!.id);
    await expect(execPromise).resolves.toBeUndefined();

    const queryPromise = db.query<{ id: string }>("SELECT id FROM test");
    expect(worker.lastMessage?.type).toBe("query");
    worker.emitSuccess(worker.lastMessage!.id, [{ id: "1" }]);
    await expect(queryPromise).resolves.toEqual([{ id: "1" }]);

    // Unknown id is ignored safely.
    expect(() => worker.emitSuccess(999)).not.toThrow();

    const badQuery = db.query("SELECT * FROM nope");
    worker.emitError(worker.lastMessage!.id, "no such table: nope");
    await expect(badQuery).rejects.toThrow("no such table: nope");

    const crashedQuery = db.query("SELECT 1");
    worker.emitWorkerFailure("worker crashed");
    await expect(crashedQuery).rejects.toThrow("worker crashed");
  });

  it("tracks and notifies storageMode changes from worker responses", async () => {
    const instances: FakeWorker[] = [];
    vi.stubGlobal(
      "Worker",
      class extends FakeWorker {
        constructor() {
          super();
          instances.push(this);
        }
      },
    );

    const { getLocalDatabase, getDatabaseStorageMode, subscribeToDatabaseStorageMode } =
      await import("./sqlite-client");

    expect(getDatabaseStorageMode()).toBe("unknown");
    const listener = vi.fn();
    const unsubscribe = subscribeToDatabaseStorageMode(listener);

    const db = getLocalDatabase();
    const first = db.exec("SELECT 1");
    const worker = instances[0];
    worker.emitSuccess(worker.lastMessage!.id, undefined, "memory");
    await first;

    expect(getDatabaseStorageMode()).toBe("memory");
    expect(listener).toHaveBeenCalledTimes(1);

    // Duplicate storageMode does not re-notify listeners.
    const second = db.exec("SELECT 2");
    worker.emitSuccess(worker.lastMessage!.id, undefined, "memory");
    await second;
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
    const third = db.exec("SELECT 3");
    worker.emitSuccess(worker.lastMessage!.id, undefined, "opfs");
    await third;

    expect(getDatabaseStorageMode()).toBe("opfs");
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
