import { afterEach, describe, expect, it, vi } from "vitest";

import worker, { type Env } from "./google-auth-worker";

function createEnv(overrides: Partial<Env> = {}): Env {
  return {
    ASSETS: {
      fetch: vi.fn().mockResolvedValue(new Response("static asset", { status: 200 })),
    },
    GOOGLE_CLIENT_ID: "client-id.apps.googleusercontent.com",
    GOOGLE_CLIENT_SECRET: "super-secret",
    ...overrides,
  };
}

const VALID_VERIFIER = "a".repeat(43);

describe("google-auth-worker", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("passes non-API requests straight to ASSETS", async () => {
    const env = createEnv();
    const res = await worker.fetch(new Request("https://merocaro.com/settings"), env);

    expect(await res.text()).toBe("static asset");
    expect(env.ASSETS.fetch).toHaveBeenCalledTimes(1);
  });

  it("exchanges auth code and sets HttpOnly Secure SameSite=Strict refresh_token cookie", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          access_token: "acc-123",
          expires_in: 3600,
          refresh_token: "ref-456",
        }),
        { status: 200 },
      ),
    );

    const env = createEnv();
    const res = await worker.fetch(
      new Request("https://merocaro.com/api/auth/google/exchange", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "https://merocaro.com",
        },
        body: JSON.stringify({
          code: "auth-code",
          redirectUri: "https://merocaro.com/settings",
          codeVerifier: VALID_VERIFIER,
        }),
      }),
      env,
    );

    expect(res.status).toBe(200);
    const data = (await res.json()) as { accessToken: string; hasRefreshToken: boolean };
    expect(data).toEqual({ accessToken: "acc-123", expiresIn: 3600, hasRefreshToken: true });
    const cookie = res.headers.get("Set-Cookie") ?? "";
    expect(cookie).toContain("merocaro_gdrive_rt=ref-456");
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("Secure");
    expect(cookie).toContain("SameSite=Strict");
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(res.headers.get("X-Frame-Options")).toBe("DENY");
    expect(res.headers.get("Referrer-Policy")).toBe("no-referrer");
    expect(res.headers.get("Cross-Origin-Resource-Policy")).toBe("same-origin");
  });

  it("forwards PKCE code_verifier during exchange", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ access_token: "acc-123", expires_in: 3600 }), {
        status: 200,
      }),
    );

    const env = createEnv();
    const res = await worker.fetch(
      new Request("https://merocaro.com/api/auth/google/exchange", {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: "https://merocaro.com" },
        body: JSON.stringify({
          code: "auth-code",
          redirectUri: "https://merocaro.com/settings",
          codeVerifier: VALID_VERIFIER,
        }),
      }),
      env,
    );

    expect(res.status).toBe(200);
    const [, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(String(init.body)).toContain(`code_verifier=${VALID_VERIFIER}`);
  });

  it("rejects exchange when PKCE codeVerifier is missing or too short", async () => {
    const env = createEnv();
    const res = await worker.fetch(
      new Request("https://merocaro.com/api/auth/google/exchange", {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: "https://merocaro.com" },
        body: JSON.stringify({
          code: "auth-code",
          redirectUri: "https://merocaro.com/settings",
          codeVerifier: "too-short",
        }),
      }),
      env,
    );

    expect(res.status).toBe(400);
  });

  it("rejects cross-origin, missing-Origin, and cross-site Sec-Fetch-Site POST requests", async () => {
    const env = createEnv();

    const crossOrigin = await worker.fetch(
      new Request("https://merocaro.com/api/auth/google/refresh", {
        method: "POST",
        headers: { Origin: "https://evil.example" },
      }),
      env,
    );
    expect(crossOrigin.status).toBe(403);

    const missingOrigin = await worker.fetch(
      new Request("https://merocaro.com/api/auth/google/refresh", {
        method: "POST",
      }),
      env,
    );
    expect(missingOrigin.status).toBe(403);

    const crossSiteFetch = await worker.fetch(
      new Request("https://merocaro.com/api/auth/google/refresh", {
        method: "POST",
        headers: {
          Origin: "https://merocaro.com",
          "Sec-Fetch-Site": "cross-site",
        },
      }),
      env,
    );
    expect(crossSiteFetch.status).toBe(403);
  });

  it("rejects exchange when redirectUri path is not /settings", async () => {
    const env = createEnv();
    const res = await worker.fetch(
      new Request("https://merocaro.com/api/auth/google/exchange", {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: "https://merocaro.com" },
        body: JSON.stringify({
          code: "auth-code",
          redirectUri: "https://merocaro.com/other",
          codeVerifier: VALID_VERIFIER,
        }),
      }),
      env,
    );

    expect(res.status).toBe(400);
  });

  it("rejects exchange when redirectUri origin differs", async () => {
    const env = createEnv();
    const res = await worker.fetch(
      new Request("https://merocaro.com/api/auth/google/exchange", {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: "https://merocaro.com" },
        body: JSON.stringify({
          code: "auth-code",
          redirectUri: "https://evil.example/settings",
          codeVerifier: VALID_VERIFIER,
        }),
      }),
      env,
    );

    expect(res.status).toBe(400);
  });

  it("refreshes access token from HttpOnly cookie", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ access_token: "acc-new", expires_in: 3600 }), {
        status: 200,
      }),
    );

    const env = createEnv();
    const res = await worker.fetch(
      new Request("https://merocaro.com/api/auth/google/refresh", {
        method: "POST",
        headers: {
          Origin: "https://merocaro.com",
          Cookie: "merocaro_gdrive_rt=ref-456",
        },
      }),
      env,
    );

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ accessToken: "acc-new", expiresIn: 3600 });
  });

  it("returns 401 when refresh cookie is missing or malformed", async () => {
    const env = createEnv();
    const missing = await worker.fetch(
      new Request("https://merocaro.com/api/auth/google/refresh", {
        method: "POST",
        headers: { Origin: "https://merocaro.com" },
      }),
      env,
    );
    expect(missing.status).toBe(401);

    const malformed = await worker.fetch(
      new Request("https://merocaro.com/api/auth/google/refresh", {
        method: "POST",
        headers: {
          Origin: "https://merocaro.com",
          Cookie: "merocaro_gdrive_rt=%E0%A4%A",
        },
      }),
      env,
    );
    expect(malformed.status).toBe(401);
  });

  it("preserves refresh cookie and returns 502 on upstream Google 5xx errors", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error: "temporarily_unavailable" }), { status: 503 }),
    );

    const env = createEnv();
    const res = await worker.fetch(
      new Request("https://merocaro.com/api/auth/google/refresh", {
        method: "POST",
        headers: {
          Origin: "https://merocaro.com",
          Cookie: "merocaro_gdrive_rt=ref-456",
        },
      }),
      env,
    );

    expect(res.status).toBe(502);
    expect(res.headers.get("Set-Cookie")).toBeNull();
  });

  it("revokes refresh token in POST body (not query string) and clears cookie on logout", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response("", { status: 200 }));
    const env = createEnv();
    const res = await worker.fetch(
      new Request("https://merocaro.com/api/auth/google/logout", {
        method: "POST",
        headers: {
          Origin: "https://merocaro.com",
          Cookie: "merocaro_gdrive_rt=ref-456",
        },
      }),
      env,
    );

    expect(res.status).toBe(200);
    expect(res.headers.get("Set-Cookie")).toContain("Max-Age=0");
    expect(res.headers.get("Set-Cookie")).toContain("SameSite=Strict");
    const [revokeUrl, revokeInit] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(revokeUrl).toBe("https://oauth2.googleapis.com/revoke");
    expect(revokeUrl).not.toContain("ref-456");
    expect(revokeInit.method).toBe("POST");
    expect(String(revokeInit.body)).toBe("token=ref-456");
  });
});
