import { GOOGLE_DRIVE_FILE_SCOPE } from "./google-drive-client";

const GOOGLE_OAUTH_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const OAUTH_STATE_STORAGE_KEY = "merocaro.gdrive.oauthState";
const OAUTH_VERIFIER_STORAGE_KEY = "merocaro.gdrive.pkceVerifier";
const OAUTH_TOKEN_STORAGE_KEY = "merocaro.gdrive.sessionToken";
const AUTH_EXCHANGE_ENDPOINT = "/api/auth/google/exchange";
const AUTH_REFRESH_ENDPOINT = "/api/auth/google/refresh";
const AUTH_LOGOUT_ENDPOINT = "/api/auth/google/logout";

let cachedToken: string | null = null;
let cachedExpiresAt = 0;

function readSessionToken(): { token: string; expiresAt: number } | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const raw = window.sessionStorage.getItem(OAUTH_TOKEN_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as { token?: unknown; expiresAt?: unknown };
    if (typeof parsed.token !== "string" || typeof parsed.expiresAt !== "number") {
      return null;
    }
    if (Date.now() >= parsed.expiresAt) {
      window.sessionStorage.removeItem(OAUTH_TOKEN_STORAGE_KEY);
      return null;
    }
    return { token: parsed.token, expiresAt: parsed.expiresAt };
  } catch {
    return null;
  }
}

export function getGoogleClientId(): string {
  const value = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  return typeof value === "string" ? value.trim() : "";
}

export function isGoogleDriveConfigured(): boolean {
  return getGoogleClientId().length > 0;
}

export function getGoogleRedirectUri(): string {
  if (typeof window === "undefined") {
    return "";
  }
  return `${window.location.origin}/settings`;
}

export function getCachedGoogleAccessToken(): string | null {
  if (cachedToken && Date.now() < cachedExpiresAt) {
    return cachedToken;
  }

  const stored = readSessionToken();
  if (!stored) {
    cachedToken = null;
    cachedExpiresAt = 0;
    return null;
  }

  cachedToken = stored.token;
  cachedExpiresAt = stored.expiresAt;
  return cachedToken;
}

export function setCachedGoogleAccessToken(token: string, expiresInSec = 3600): void {
  cachedToken = token;
  cachedExpiresAt = Date.now() + Math.max(60, expiresInSec - 60) * 1000;
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.sessionStorage.setItem(
      OAUTH_TOKEN_STORAGE_KEY,
      JSON.stringify({ token: cachedToken, expiresAt: cachedExpiresAt }),
    );
  } catch {
    // Ignore storage write errors.
  }
}

export function clearCachedGoogleAccessToken(): void {
  cachedToken = null;
  cachedExpiresAt = 0;
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.sessionStorage.removeItem(OAUTH_TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage removal errors.
  }
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function createRandomToken(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(bytes);
    return toBase64Url(bytes);
  }
  throw new Error("Secure random generator is unavailable in this browser.");
}

async function createPkceChallenge(verifier: string): Promise<string> {
  if (typeof crypto === "undefined" || !crypto.subtle) {
    throw new Error("Web Crypto API is unavailable in this browser.");
  }
  const data = new TextEncoder().encode(verifier);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return toBase64Url(new Uint8Array(digest));
}

export function buildGoogleAuthUrl(params: {
  clientId: string;
  redirectUri: string;
  state: string;
  codeChallenge?: string;
  prompt?: "" | "consent";
}): string {
  const search = new URLSearchParams({
    client_id: params.clientId,
    redirect_uri: params.redirectUri,
    response_type: "code",
    access_type: "offline",
    scope: GOOGLE_DRIVE_FILE_SCOPE,
    include_granted_scopes: "true",
    state: params.state,
  });

  if (params.codeChallenge) {
    search.set("code_challenge", params.codeChallenge);
    search.set("code_challenge_method", "S256");
  }

  if (params.prompt) {
    search.set("prompt", params.prompt);
  }

  return `${GOOGLE_OAUTH_AUTH_URL}?${search.toString()}`;
}

/**
 * Starts a COOP-safe same-tab Google OAuth 2.0 Authorization Code flow with PKCE (S256).
 * Compatible with `Cross-Origin-Opener-Policy: same-origin` (SQLite WASM + OPFS),
 * mobile/PWA browsers, and long-lived refresh tokens via the Cloudflare Worker.
 */
export async function startGoogleOAuthRedirect(prompt: "" | "consent" = "consent"): Promise<void> {
  const clientId = getGoogleClientId();
  if (!clientId) {
    throw new Error("Google Drive sync is not configured (missing VITE_GOOGLE_CLIENT_ID).");
  }
  if (typeof window === "undefined") {
    throw new Error("Google sign-in is only available in the browser.");
  }

  const state = createRandomToken(16);
  const codeVerifier = createRandomToken(32);
  const codeChallenge = await createPkceChallenge(codeVerifier);

  try {
    window.sessionStorage.setItem(OAUTH_STATE_STORAGE_KEY, state);
    window.sessionStorage.setItem(OAUTH_VERIFIER_STORAGE_KEY, codeVerifier);
  } catch {
    throw new Error("Session storage is required to complete Google sign-in.");
  }

  const authUrl = buildGoogleAuthUrl({
    clientId,
    redirectUri: getGoogleRedirectUri(),
    state,
    codeChallenge,
    prompt,
  });
  window.location.assign(authUrl);
}

export interface ParsedOAuthCallback {
  code?: string;
  codeVerifier?: string;
  error?: string;
}

export function parseGoogleOAuthCallbackSearch(
  search: string,
  expectedState: string | null,
): ParsedOAuthCallback | null {
  const raw = search.startsWith("?") ? search.slice(1) : search;
  if (!raw) {
    return null;
  }

  const params = new URLSearchParams(raw);
  const code = params.get("code");
  const error = params.get("error");
  if (!code && !error) {
    return null;
  }

  const returnedState = params.get("state");
  if (!expectedState || returnedState !== expectedState) {
    return { error: "Google sign-in state mismatch. Please try connecting again." };
  }

  if (error) {
    const desc = params.get("error_description");
    return { error: desc || `Google sign-in failed: ${error}` };
  }

  return { code: code ?? undefined };
}

export function consumeGoogleOAuthCallbackFromUrl(): ParsedOAuthCallback | null {
  if (typeof window === "undefined") {
    return null;
  }

  let expectedState: string | null;
  let codeVerifier: string | null;
  try {
    expectedState = window.sessionStorage.getItem(OAUTH_STATE_STORAGE_KEY);
    codeVerifier = window.sessionStorage.getItem(OAUTH_VERIFIER_STORAGE_KEY);
  } catch {
    expectedState = null;
    codeVerifier = null;
  }

  const parsed = parseGoogleOAuthCallbackSearch(window.location.search, expectedState);
  if (!parsed) {
    return null;
  }

  try {
    window.sessionStorage.removeItem(OAUTH_STATE_STORAGE_KEY);
    window.sessionStorage.removeItem(OAUTH_VERIFIER_STORAGE_KEY);
  } catch {
    // Ignore storage removal errors.
  }

  const cleanParams = new URLSearchParams(window.location.search);
  cleanParams.delete("code");
  cleanParams.delete("state");
  cleanParams.delete("scope");
  cleanParams.delete("iss");
  cleanParams.delete("error");
  cleanParams.delete("error_description");
  const nextQuery = cleanParams.toString();
  const nextUrl = `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ""}${window.location.hash}`;
  window.history.replaceState(null, "", nextUrl);

  if (parsed.code && codeVerifier) {
    return { ...parsed, codeVerifier };
  }
  return parsed;
}

interface WorkerTokenResponse {
  accessToken?: string;
  expiresIn?: number;
  error?: string;
}

export async function exchangeGoogleAuthCode(code: string, codeVerifier?: string): Promise<string> {
  const response = await fetch(AUTH_EXCHANGE_ENDPOINT, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      code,
      redirectUri: getGoogleRedirectUri(),
      ...(codeVerifier ? { codeVerifier } : {}),
    }),
  });

  if (response.status === 404) {
    throw new Error(
      "OAuth Worker endpoint not found. Run with Cloudflare/wrangler dev or deploy to Cloudflare.",
    );
  }

  const payload = (await response.json()) as WorkerTokenResponse;
  if (!response.ok || !payload.accessToken) {
    throw new Error(payload.error || "Failed to complete Google sign-in.");
  }

  setCachedGoogleAccessToken(payload.accessToken, payload.expiresIn ?? 3600);
  return payload.accessToken;
}

export async function refreshGoogleAccessToken(): Promise<string | null> {
  try {
    const response = await fetch(AUTH_REFRESH_ENDPOINT, {
      method: "POST",
      credentials: "include",
    });
    if (!response.ok) {
      return null;
    }
    const payload = (await response.json()) as WorkerTokenResponse;
    if (!payload.accessToken) {
      return null;
    }
    setCachedGoogleAccessToken(payload.accessToken, payload.expiresIn ?? 3600);
    return payload.accessToken;
  } catch {
    return null;
  }
}

export async function ensureGoogleAccessToken(): Promise<string | null> {
  const cached = getCachedGoogleAccessToken();
  if (cached) {
    return cached;
  }
  return refreshGoogleAccessToken();
}

export async function logoutGoogleDrive(): Promise<void> {
  clearCachedGoogleAccessToken();
  if (typeof window === "undefined") {
    return;
  }
  try {
    await fetch(AUTH_LOGOUT_ENDPOINT, {
      method: "POST",
      credentials: "include",
    });
  } catch {
    // Ignore network error on best-effort logout.
  }
}
