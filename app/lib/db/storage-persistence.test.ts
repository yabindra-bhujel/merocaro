import { afterEach, describe, expect, it, vi } from "vitest";

import { getStoragePersistenceState, requestPersistentStorage } from "./storage-persistence";

const originalStorage = navigator.storage;

function mockStorage(
  impl: { persisted?: () => Promise<boolean>; persist?: () => Promise<boolean> } | undefined,
) {
  Object.defineProperty(navigator, "storage", {
    value: impl,
    configurable: true,
  });
}

describe("storage-persistence", () => {
  afterEach(() => {
    Object.defineProperty(navigator, "storage", {
      value: originalStorage,
      configurable: true,
    });
  });

  it("reports unsupported when StorageManager API is unavailable", async () => {
    mockStorage(undefined);
    expect(await getStoragePersistenceState()).toBe("unsupported");
    expect(await requestPersistentStorage()).toBe("unsupported");
  });

  it("returns granted or prompt from persisted()", async () => {
    mockStorage({
      persisted: vi.fn(async () => true),
      persist: vi.fn(async () => true),
    });
    expect(await getStoragePersistenceState()).toBe("granted");

    mockStorage({
      persisted: vi.fn(async () => false),
      persist: vi.fn(async () => false),
    });
    expect(await getStoragePersistenceState()).toBe("prompt");
  });

  it("returns granted or denied from persist()", async () => {
    const persistGrant = vi.fn(async () => true);
    mockStorage({
      persisted: vi.fn(async () => false),
      persist: persistGrant,
    });
    expect(await requestPersistentStorage()).toBe("granted");
    expect(persistGrant).toHaveBeenCalledTimes(1);

    mockStorage({
      persisted: vi.fn(async () => false),
      persist: vi.fn(async () => false),
    });
    expect(await requestPersistentStorage()).toBe("denied");
  });
});
