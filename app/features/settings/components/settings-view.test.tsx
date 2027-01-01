import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "~/components/ui/tooltip";
import { emptyInvoiceSenderProfile } from "~/features/billing/invoicing/data/invoice-sender-profile-schema";
import { AppShell } from "~/features/workspace-shell";
import { CALENDAR_SYSTEM_STORAGE_KEY } from "~/lib/nepali-date";
import {
  HIDDEN_NAV_STORAGE_KEY,
  NUMBER_FORMAT_STORAGE_KEY,
  THEME_STORAGE_KEY,
} from "~/lib/preferences";

import { SettingsView } from "./settings-view";

vi.mock("~/features/billing/invoicing/data/sqlite-invoice-sender-profile-repository", () => ({
  createSqliteInvoiceSenderProfileRepository: () => ({
    get: async () => emptyInvoiceSenderProfile(),
    save: async (profile: ReturnType<typeof emptyInvoiceSenderProfile>) => profile,
  }),
}));

function renderSettingsWithShell() {
  return render(
    <TooltipProvider>
      <MemoryRouter initialEntries={["/settings"]}>
        <AppShell>
          <SettingsView />
        </AppShell>
      </MemoryRouter>
    </TooltipProvider>,
  );
}

describe("SettingsView", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove("dark");
  });

  it("updates calendar system, number format, and appearance preferences", async () => {
    const user = userEvent.setup();
    renderSettingsWithShell();

    await user.click(screen.getByRole("button", { name: "BS" }));
    expect(window.localStorage.getItem(CALENDAR_SYSTEM_STORAGE_KEY)).toBe("bs");

    await user.click(screen.getByRole("button", { name: "100,000" }));
    expect(window.localStorage.getItem(NUMBER_FORMAT_STORAGE_KEY)).toBe("intl");

    await user.click(screen.getByRole("button", { name: "Dark" }));
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("toggles sidebar visibility live and restores all items with Show all", async () => {
    const user = userEvent.setup();
    renderSettingsWithShell();

    const sidebarNav = screen.getByRole("navigation", {
      name: "Workspace apps",
    });
    expect(within(sidebarNav).getByRole("link", { name: "Notes" })).toBeVisible();

    await user.click(screen.getByRole("switch", { name: "Show Notes" }));
    expect(within(sidebarNav).queryByRole("link", { name: "Notes" })).not.toBeInTheDocument();
    expect(window.localStorage.getItem(HIDDEN_NAV_STORAGE_KEY)).toBe(JSON.stringify(["notes"]));
    expect(screen.getByText("1 hidden")).toBeVisible();

    // Hiding a parent disables its child switches.
    await user.click(screen.getByRole("switch", { name: "Show Finance" }));
    expect(within(sidebarNav).queryByRole("button", { name: "Finance" })).not.toBeInTheDocument();
    expect(screen.getByRole("switch", { name: "Show Budget" })).toBeDisabled();

    // Settings always remains visible in sidebar.
    expect(within(sidebarNav).getByRole("link", { name: "Settings" })).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Show all" }));

    expect(within(sidebarNav).getByRole("link", { name: "Notes" })).toBeVisible();
    expect(within(sidebarNav).getByRole("button", { name: "Finance" })).toBeVisible();
    expect(window.localStorage.getItem(HIDDEN_NAV_STORAGE_KEY)).toBeNull();
  });
});
