import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { InstallAppSection } from "./install-app-section";

describe("InstallAppSection", () => {
  it("shows iOS home-screen steps on iPhone user agent", () => {
    vi.stubGlobal("navigator", {
      ...navigator,
      userAgent:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
      platform: "iPhone",
      maxTouchPoints: 5,
    });

    render(<InstallAppSection />);

    expect(screen.getByText(/add merocaro to your phone/i)).toBeVisible();
    expect(screen.getByText(/add to home screen/i)).toBeVisible();

    vi.unstubAllGlobals();
  });
});
