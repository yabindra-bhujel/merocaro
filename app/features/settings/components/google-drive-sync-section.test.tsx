import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { GoogleDriveSyncSection } from "./google-drive-sync-section";

describe("GoogleDriveSyncSection", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("shows setup instructions when VITE_GOOGLE_CLIENT_ID is missing", () => {
    vi.stubEnv("VITE_GOOGLE_CLIENT_ID", "");

    render(<GoogleDriveSyncSection />);

    expect(screen.getByText("Setup required")).toBeVisible();
    expect(screen.getByText(/VITE_GOOGLE_CLIENT_ID/)).toBeVisible();
  });

  it("shows Connect button when VITE_GOOGLE_CLIENT_ID is configured", () => {
    vi.stubEnv("VITE_GOOGLE_CLIENT_ID", "123456.apps.googleusercontent.com");

    render(<GoogleDriveSyncSection />);

    expect(screen.getByText("Not connected")).toBeVisible();
    expect(screen.getByRole("button", { name: /^connect$/i })).toBeVisible();
  });
});
