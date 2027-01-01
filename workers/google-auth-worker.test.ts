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

  it("exchanges auth code and sets HttpOnly Secure refresh_token cookie", async () => {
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
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: "auth-code",
          redirectUri: "https://merocaro.com/settings",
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
          codeVerifier: "verifier-xyz",
        }),
      }),
      env,
    );

    expect(res.status).toBe(200);
    const [, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(String(init.body)).toContain("code_verifier=verifier-xyz");
  });

  it("rejects cross-origin POST requests", async () => {
    const env = createEnv();
    const res = await worker.fetch(
      new Request("https://merocaro.com/api/auth/google/refresh", {
        method: "POST",
        headers: { Origin: "https://evil.example" },
      }),
      env,
    );

    expect(res.status).toBe(403);
  });

  it("rejects exchange when redirectUri path is not /settings", async () => {
    const env = createEnv();
    const res = await worker.fetch(
      new Request("https://merocaro.com/api/auth/google/exchange", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: "auth-code",
          redirectUri: "https://merocaro.com/other",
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
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: "auth-code",
          redirectUri: "https://evil.example/settings",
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
        headers: { Cookie: "merocaro_gdrive_rt=ref-456" },
      }),
      env,
    );

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ accessToken: "acc-new", expiresIn: 3600 });
  });

  it("returns 401 when refresh cookie is missing", async () => {
    const env = createEnv();
    const res = await worker.fetch(
      new Request("https://merocaro.com/api/auth/google/refresh", {
        method: "POST",
      }),
      env,
    );

    expect(res.status).toBe(401);
  });

  it("clears cookie on logout", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("", { status: 200 }));
    const env = createEnv();
    const res = await worker.fetch(
      new Request("https://merocaro.com/api/auth/google/logout", {
        method: "POST",
        headers: { Cookie: "merocaro_gdrive_rt=ref-456" },
      }),
      env,
    );

    expect(res.status).toBe(200);
    expect(res.headers.get("Set-Cookie")).toContain("Max-Age=0");
  });
});
