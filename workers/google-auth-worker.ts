export interface Env {
  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
}

interface GoogleTokenEndpointResponse {
  access_token?: string;
  expires_in?: number;
  refresh_token?: string;
  error?: string;
  error_description?: string;
}

const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_REVOKE_URL = "https://oauth2.googleapis.com/revoke";
const REFRESH_COOKIE_NAME = "merocaro_gdrive_rt";
const REFRESH_COOKIE_MAX_AGE_SEC = 60 * 60 * 24 * 365;
const ALLOWED_REDIRECT_PATH = "/settings";

function jsonResponse(
  body: Record<string, unknown>,
  status = 200,
  headers?: HeadersInit,
): Response {
  const responseHeaders = new Headers(headers);
  responseHeaders.set("Content-Type", "application/json; charset=utf-8");
  responseHeaders.set("Cache-Control", "no-store");
  return new Response(JSON.stringify(body), {
    status,
    headers: responseHeaders,
  });
}

function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get("Cookie");
  if (!header) {
    return null;
  }
  const parts = header.split(";");
  for (const part of parts) {
    const [rawKey, ...rest] = part.trim().split("=");
    if (rawKey === name) {
      return decodeURIComponent(rest.join("="));
    }
  }
  return null;
}

function buildRefreshCookie(
  request: Request,
  token: string,
  maxAge = REFRESH_COOKIE_MAX_AGE_SEC,
): string {
  const isHttps = new URL(request.url).protocol === "https:";
  const attributes = [
    `${REFRESH_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/api/auth/google",
    `Max-Age=${maxAge}`,
    "HttpOnly",
    "SameSite=Lax",
  ];
  if (isHttps) {
    attributes.push("Secure");
  }
  return attributes.join("; ");
}

function isAllowedOrigin(request: Request): boolean {
  const origin = request.headers.get("Origin");
  if (!origin) {
    return true;
  }
  try {
    return origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

function isValidRedirectUri(candidate: string, requestUrl: string): boolean {
  try {
    const parsed = new URL(candidate);
    return (
      parsed.origin === new URL(requestUrl).origin && parsed.pathname === ALLOWED_REDIRECT_PATH
    );
  } catch {
    return false;
  }
}

async function handleExchange(request: Request, env: Env): Promise<Response> {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    return jsonResponse({ error: "Google OAuth secrets are not configured on the Worker." }, 500);
  }

  let body: { code?: unknown; redirectUri?: unknown; codeVerifier?: unknown };
  try {
    body = (await request.json()) as {
      code?: unknown;
      redirectUri?: unknown;
      codeVerifier?: unknown;
    };
  } catch {
    return jsonResponse({ error: "Invalid JSON body." }, 400);
  }

  const code = typeof body.code === "string" ? body.code.trim() : "";
  const redirectUri = typeof body.redirectUri === "string" ? body.redirectUri.trim() : "";
  const codeVerifier = typeof body.codeVerifier === "string" ? body.codeVerifier.trim() : "";
  if (!code || !redirectUri) {
    return jsonResponse({ error: "Missing code or redirectUri." }, 400);
  }
  if (!isValidRedirectUri(redirectUri, request.url)) {
    return jsonResponse({ error: "Invalid redirectUri." }, 400);
  }

  const form = new URLSearchParams({
    code,
    client_id: env.GOOGLE_CLIENT_ID,
    client_secret: env.GOOGLE_CLIENT_SECRET,
    redirect_uri: redirectUri,
    grant_type: "authorization_code",
  });
  if (codeVerifier) {
    form.set("code_verifier", codeVerifier);
  }

  const tokenRes = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: form.toString(),
  });
  const payload = (await tokenRes.json()) as GoogleTokenEndpointResponse;
  if (!tokenRes.ok || !payload.access_token) {
    return jsonResponse(
      { error: payload.error_description || payload.error || "Failed to exchange Google code." },
      400,
    );
  }

  const headers = new Headers();
  if (payload.refresh_token) {
    headers.append("Set-Cookie", buildRefreshCookie(request, payload.refresh_token));
  }

  return jsonResponse(
    {
      accessToken: payload.access_token,
      expiresIn: payload.expires_in ?? 3600,
      hasRefreshToken: Boolean(payload.refresh_token || readCookie(request, REFRESH_COOKIE_NAME)),
    },
    200,
    headers,
  );
}

async function handleRefresh(request: Request, env: Env): Promise<Response> {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    return jsonResponse({ error: "Google OAuth secrets are not configured on the Worker." }, 500);
  }

  const refreshToken = readCookie(request, REFRESH_COOKIE_NAME);
  if (!refreshToken) {
    return jsonResponse({ error: "No Google Drive session found." }, 401);
  }

  const form = new URLSearchParams({
    refresh_token: refreshToken,
    client_id: env.GOOGLE_CLIENT_ID,
    client_secret: env.GOOGLE_CLIENT_SECRET,
    grant_type: "refresh_token",
  });

  const tokenRes = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: form.toString(),
  });
  const payload = (await tokenRes.json()) as GoogleTokenEndpointResponse;

  if (!tokenRes.ok || !payload.access_token) {
    const clearHeaders = new Headers();
    clearHeaders.append("Set-Cookie", buildRefreshCookie(request, "", 0));
    return jsonResponse(
      { error: payload.error_description || payload.error || "Session expired." },
      401,
      clearHeaders,
    );
  }

  const headers = new Headers();
  if (payload.refresh_token) {
    headers.append("Set-Cookie", buildRefreshCookie(request, payload.refresh_token));
  }

  return jsonResponse(
    {
      accessToken: payload.access_token,
      expiresIn: payload.expires_in ?? 3600,
    },
    200,
    headers,
  );
}

async function handleLogout(request: Request): Promise<Response> {
  const refreshToken = readCookie(request, REFRESH_COOKIE_NAME);
  if (refreshToken) {
    try {
      await fetch(`${GOOGLE_REVOKE_URL}?token=${encodeURIComponent(refreshToken)}`, {
        method: "POST",
      });
    } catch {
      // Best-effort revoke.
    }
  }

  const headers = new Headers();
  headers.append("Set-Cookie", buildRefreshCookie(request, "", 0));
  return jsonResponse({ ok: true }, 200, headers);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const isAuthRoute = url.pathname.startsWith("/api/auth/google/");

    if (isAuthRoute && request.method === "POST" && !isAllowedOrigin(request)) {
      return jsonResponse({ error: "Cross-origin request rejected." }, 403);
    }

    if (request.method === "POST" && url.pathname === "/api/auth/google/exchange") {
      return handleExchange(request, env);
    }
    if (request.method === "POST" && url.pathname === "/api/auth/google/refresh") {
      return handleRefresh(request, env);
    }
    if (request.method === "POST" && url.pathname === "/api/auth/google/logout") {
      return handleLogout(request);
    }

    return env.ASSETS.fetch(request);
  },
};
