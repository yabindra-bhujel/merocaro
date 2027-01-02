/* eslint-env serviceworker */
const CACHE_VERSION = "merocaro-v0.7.0";
const PRECACHE_URLS = [
  "/",
  "/calendar",
  "/date-tools/converter",
  "/date-tools/calculator",
  "/budget",
  "/budget/recurring",
  "/budget/hisab",
  "/finance/assets",
  "/finance/salary-tax",
  "/finance/vat-tds",
  "/finance/emi",
  "/finance/emi/interest",
  "/invoices",
  "/rent",
  "/notes",
  "/settings",
  "/about",
  "/site.webmanifest",
  "/icon-192.png",
  "/icon-512.png",
  "/favicon.ico",
  "/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) =>
      cache.addAll(PRECACHE_URLS).catch(() => {
        // Best-effort precache — individual route HTML may differ by host.
        return Promise.allSettled(PRECACHE_URLS.map((url) => cache.add(url)));
      }),
    ),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key))),
    ),
  );
  self.clients.claim();
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

function isSameOrigin(request) {
  try {
    return new URL(request.url).origin === self.location.origin;
  } catch {
    return false;
  }
}

async function networkFirstNavigation(request) {
  try {
    const fresh = await fetch(request);
    if (fresh.ok) {
      const cache = await caches.open(CACHE_VERSION);
      await cache.put(request, fresh.clone());
    }
    return fresh;
  } catch {
    const cached = await caches.match(request);
    if (cached) {
      return cached;
    }
    return (
      (await caches.match("/calendar")) ||
      (await caches.match("/")) ||
      Response.error()
    );
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_VERSION);
  const cached = await cache.match(request);

  const networkPromise = fetch(request)
    .then((response) => {
      if (response.ok) {
        void cache.put(request, response.clone());
      }
      return response;
    })
    .catch(() => undefined);

  if (cached) {
    return cached;
  }

  return (await networkPromise) ?? Response.error();
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || !isSameOrigin(request)) {
    return;
  }

  const url = new URL(request.url);
  if (
    url.pathname === "/sw.js" ||
    url.pathname === "/guide" ||
    url.pathname.startsWith("/guide/") ||
    url.pathname.startsWith("/api/") ||
    url.searchParams.has("code") ||
    url.searchParams.has("state") ||
    url.searchParams.has("error")
  ) {
    return;
  }

  if (request.mode === "navigate" || request.headers.get("accept")?.includes("text/html")) {
    event.respondWith(networkFirstNavigation(request));
    return;
  }

  event.respondWith(staleWhileRevalidate(request));
});
