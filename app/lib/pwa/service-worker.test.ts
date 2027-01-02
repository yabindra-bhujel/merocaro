import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import vm from "node:vm";

import { describe, expect, it, vi } from "vitest";

interface MockFetchEvent {
  request: {
    method: string;
    url: string;
    mode: string;
    headers: { get(name: string): string | null };
  };
  respondWith: ReturnType<typeof vi.fn>;
}

type FetchListener = (event: MockFetchEvent) => void;

function loadServiceWorkerFetchListener(): FetchListener {
  const source = readFileSync(resolve(process.cwd(), "public/sw.js"), "utf8");
  const listeners = new Map<string, FetchListener>();

  const mockCache = {
    addAll: vi.fn().mockResolvedValue(undefined),
    add: vi.fn().mockResolvedValue(undefined),
    put: vi.fn().mockResolvedValue(undefined),
  };

  const mockSelf = {
    location: { origin: "https://merocaro.com" },
    clients: { claim: vi.fn() },
    skipWaiting: vi.fn(),
    addEventListener: vi.fn((type: string, listener: FetchListener) => {
      listeners.set(type, listener);
    }),
  };

  const context = vm.createContext({
    self: mockSelf,
    URL,
    Promise,
    Response,
    fetch: vi.fn().mockResolvedValue(new Response("ok", { status: 200 })),
    caches: {
      open: vi.fn().mockResolvedValue(mockCache),
      match: vi.fn().mockResolvedValue(undefined),
      keys: vi.fn().mockResolvedValue([]),
      delete: vi.fn().mockResolvedValue(true),
    },
  });

  vm.runInContext(source, context);

  const fetchListener = listeners.get("fetch");
  if (!fetchListener) {
    throw new Error("Expected public/sw.js to register a fetch listener");
  }
  return fetchListener;
}

function createNavigationEvent(url: string): MockFetchEvent {
  return {
    request: {
      method: "GET",
      url,
      mode: "navigate",
      headers: {
        get: (name: string) => (name.toLowerCase() === "accept" ? "text/html" : null),
      },
    },
    respondWith: vi.fn(),
  };
}

describe("public/sw.js fetch routing", () => {
  it("bypasses /guide and /guide/* so the companion guide worker handles them directly", () => {
    const onFetch = loadServiceWorkerFetchListener();

    for (const path of [
      "https://merocaro.com/guide",
      "https://merocaro.com/guide/",
      "https://merocaro.com/guide/nepal-income-tax",
      "https://merocaro.com/guide/_astro/index.css",
      "https://merocaro.com/guide/sitemap-index.xml",
    ]) {
      const event = createNavigationEvent(path);
      onFetch(event);
      expect(event.respondWith, `expected ${path} to bypass SW`).not.toHaveBeenCalled();
    }
  });

  it("bypasses /sw.js, /api/*, and OAuth callback query params", () => {
    const onFetch = loadServiceWorkerFetchListener();

    for (const url of [
      "https://merocaro.com/sw.js",
      "https://merocaro.com/api/auth/google/refresh",
      "https://merocaro.com/settings?code=abc&state=xyz",
    ]) {
      const event = createNavigationEvent(url);
      onFetch(event);
      expect(event.respondWith, `expected ${url} to bypass SW`).not.toHaveBeenCalled();
    }
  });

  it("still handles regular app routes and non-/guide prefixes", () => {
    const onFetch = loadServiceWorkerFetchListener();

    for (const url of [
      "https://merocaro.com/",
      "https://merocaro.com/calendar",
      "https://merocaro.com/guidebook",
    ]) {
      const event = createNavigationEvent(url);
      onFetch(event);
      expect(event.respondWith, `expected ${url} to be handled by SW`).toHaveBeenCalledTimes(1);
    }
  });
});
