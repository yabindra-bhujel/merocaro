import { describe, expect, it } from "vitest";

import { buildGoogleAuthUrl, parseGoogleOAuthCallbackSearch } from "./google-auth";
import { GOOGLE_DRIVE_FILE_SCOPE } from "./google-drive-client";

describe("google-auth authorization code flow", () => {
  it("builds a valid offline OAuth 2.0 URL with PKCE for drive.file", () => {
    const url = new URL(
      buildGoogleAuthUrl({
        clientId: "123.apps.googleusercontent.com",
        redirectUri: "https://merocaro.com/settings",
        state: "nonce-123",
        codeChallenge: "challenge-xyz",
        prompt: "consent",
      }),
    );

    expect(url.origin + url.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    expect(url.searchParams.get("client_id")).toBe("123.apps.googleusercontent.com");
    expect(url.searchParams.get("redirect_uri")).toBe("https://merocaro.com/settings");
    expect(url.searchParams.get("response_type")).toBe("code");
    expect(url.searchParams.get("access_type")).toBe("offline");
    expect(url.searchParams.get("scope")).toBe(GOOGLE_DRIVE_FILE_SCOPE);
    expect(url.searchParams.get("state")).toBe("nonce-123");
    expect(url.searchParams.get("code_challenge")).toBe("challenge-xyz");
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    expect(url.searchParams.get("prompt")).toBe("consent");
  });

  it("parses authorization code when state matches", () => {
    const result = parseGoogleOAuthCallbackSearch("?code=auth_xyz&state=nonce-123", "nonce-123");

    expect(result).toEqual({
      code: "auth_xyz",
    });
  });

  it("rejects mismatched or missing expected OAuth state (fail-closed)", () => {
    const mismatched = parseGoogleOAuthCallbackSearch("?code=auth_xyz&state=wrong", "expected");
    const missing = parseGoogleOAuthCallbackSearch("?code=auth_xyz&state=any", null);

    expect(mismatched?.code).toBeUndefined();
    expect(mismatched?.error).toMatch(/state mismatch/i);
    expect(missing?.code).toBeUndefined();
    expect(missing?.error).toMatch(/state mismatch/i);
  });

  it("ignores unrelated query strings", () => {
    expect(parseGoogleOAuthCallbackSearch("?tab=general", null)).toBeNull();
    expect(parseGoogleOAuthCallbackSearch("", null)).toBeNull();
  });
});
