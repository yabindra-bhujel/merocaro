import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";

import { APP_VERSION } from "~/lib/app-version";

import { AboutView } from "./about-view";

describe("AboutView", () => {
  it("renders about, privacy, license, disclaimer, and version info", () => {
    render(
      <MemoryRouter>
        <AboutView />
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { name: "About & Privacy" })).toBeInTheDocument();
    expect(screen.getByText(/local-first utility workspace built for Nepal/i)).toBeInTheDocument();
    expect(screen.getByText("Stored locally on your device")).toBeInTheDocument();
    expect(screen.getByText("No accounts, no backend uploads")).toBeInTheDocument();
    expect(screen.getByText("Backups stay in your control")).toBeInTheDocument();
    expect(screen.getByText("Open source (GNU AGPL-3.0)")).toBeInTheDocument();
    expect(screen.getByText("Feedback & bugs")).toBeInTheDocument();
    expect(screen.getByText("Informational estimates")).toBeInTheDocument();
    expect(screen.getByText(`merocaro v${APP_VERSION}`)).toBeInTheDocument();
  });

  it("links to settings and the public GitHub repository safely", () => {
    render(
      <MemoryRouter>
        <AboutView />
      </MemoryRouter>,
    );

    const settingsLinks = screen.getAllByRole("link", { name: "Settings" });
    expect(settingsLinks.length).toBeGreaterThanOrEqual(1);
    for (const link of settingsLinks) {
      expect(link).toHaveAttribute("href", "/settings");
    }

    const githubLink = screen.getByRole("link", { name: "GitHub" });
    expect(githubLink).toHaveAttribute("href", "https://github.com/yabindra-bhujel/merocaro");
    expect(githubLink).toHaveAttribute("rel", "noopener noreferrer");
    expect(githubLink).toHaveAttribute("target", "_blank");

    const issuesLink = screen.getByRole("link", { name: "GitHub Issues" });
    expect(issuesLink).toHaveAttribute(
      "href",
      "https://github.com/yabindra-bhujel/merocaro/issues",
    );
    expect(issuesLink).toHaveAttribute("rel", "noopener noreferrer");
    expect(issuesLink).toHaveAttribute("target", "_blank");
  });
});
