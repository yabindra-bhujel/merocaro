import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "~/components/ui/tooltip";

import { AppShell } from "./app-shell";

const mockStorageState = vi.hoisted(() => ({
  mode: "unknown" as "unknown" | "opfs" | "memory",
}));

vi.mock("~/lib/db/sqlite-client", () => ({
  getDatabaseStorageMode: () => mockStorageState.mode,
  subscribeToDatabaseStorageMode: () => () => {},
}));

function renderShell(initialEntry = "/calendar") {
  return render(
    <TooltipProvider>
      <MemoryRouter initialEntries={[initialEntry]}>
        <AppShell>
          <h1>Active View</h1>
        </AppShell>
      </MemoryRouter>
    </TooltipProvider>,
  );
}

describe("AppShell", () => {
  it("renders skip link, single main landmark, sidebar links, and no footer storage text", () => {
    renderShell("/calendar");

    expect(screen.getByRole("link", { name: "Skip to main content" })).toHaveAttribute(
      "href",
      "#main-content",
    );
    expect(screen.getAllByRole("main")).toHaveLength(1);

    expect(screen.getByRole("link", { name: "merocaro" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Home" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("link", { name: "Calendar" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Notes" })).not.toHaveAttribute("aria-current");
    expect(screen.queryByText(/OPFS/i)).not.toBeInTheDocument();
    expect(screen.queryByText("Apps")).not.toBeInTheDocument();
  });

  it("marks Home as current on the workspace root", () => {
    renderShell("/");

    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: "Date Tools" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("updates active state when clicking a different app and toggles the sidebar", async () => {
    const user = userEvent.setup();
    renderShell("/calendar");

    await user.click(screen.getByRole("link", { name: "Notes" }));
    expect(screen.getByRole("link", { name: "Notes" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Calendar" })).not.toHaveAttribute("aria-current");

    const toggle = screen.getByRole("button", { name: "Toggle sidebar" });
    await user.click(toggle);
    expect(document.querySelector('[data-state="collapsed"]')).not.toBeNull();

    await user.click(toggle);
    expect(document.querySelector('[data-state="expanded"]')).not.toBeNull();
  });

  it("toggles child navigation items under Date Tools as a dropdown", async () => {
    const user = userEvent.setup();
    renderShell("/calendar");

    const parentButton = screen.getByRole("button", { name: "Date Tools" });
    expect(parentButton).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: "Converter" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Age & Duration" })).toBeInTheDocument();

    await user.click(parentButton);
    expect(parentButton).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("link", { name: "Converter" })).not.toBeInTheDocument();

    await user.click(parentButton);
    expect(parentButton).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: "Converter" })).toBeInTheDocument();
  });

  it("auto-expands and toggles child navigation items under Finance", async () => {
    const user = userEvent.setup();
    renderShell("/finance/salary-tax");

    const financeButton = screen.getByRole("button", { name: "Finance" });
    expect(financeButton).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: "Salary & Tax" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Budget" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Assets" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "VAT & TDS" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Loan & Interest" })).toBeInTheDocument();

    await user.click(financeButton);
    expect(financeButton).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("link", { name: "Salary & Tax" })).not.toBeInTheDocument();

    await user.click(financeButton);
    expect(financeButton).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: "Budget" })).toBeInTheDocument();
  });

  it("auto-expands and toggles child navigation items under Billing", async () => {
    const user = userEvent.setup();
    renderShell("/rent");

    const billingButton = screen.getByRole("button", { name: "Billing" });
    expect(billingButton).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: "Rent" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Invoices" })).toBeInTheDocument();

    await user.click(billingButton);
    expect(billingButton).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("link", { name: "Rent" })).not.toBeInTheDocument();
  });

  it("shows dismissible warning banner when running in temporary memory storage mode", async () => {
    mockStorageState.mode = "memory";
    const user = userEvent.setup();
    renderShell("/calendar");

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(/Temporary storage mode/i);
    expect(screen.getByRole("link", { name: "Export backup" })).toHaveAttribute(
      "href",
      "/settings",
    );

    await user.click(screen.getByRole("button", { name: "Dismiss storage warning" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    mockStorageState.mode = "unknown";
  });

  it("renders command palette trigger inside the sidebar without a top bar", async () => {
    const onOpen = vi.fn();
    const user = userEvent.setup();
    render(
      <TooltipProvider>
        <MemoryRouter initialEntries={["/calendar"]}>
          <AppShell onOpenCommandPalette={onOpen}>
            <h1>Active View</h1>
          </AppShell>
        </MemoryRouter>
      </TooltipProvider>,
    );

    const trigger = screen.getByRole("button", { name: "Open command palette" });
    expect(screen.getByRole("main").contains(trigger)).toBe(false);
    await user.click(trigger);
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("renders a mobile top bar that opens the navigation drawer and closes on link click", async () => {
    const originalInnerWidth = window.innerWidth;
    const onOpen = vi.fn();
    const user = userEvent.setup();

    Object.defineProperty(window, "innerWidth", {
      writable: true,
      configurable: true,
      value: 375,
    });

    try {
      render(
        <TooltipProvider>
          <MemoryRouter initialEntries={["/calendar"]}>
            <AppShell onOpenCommandPalette={onOpen}>
              <h1>Active View</h1>
            </AppShell>
          </MemoryRouter>
        </TooltipProvider>,
      );

      const menuButton = screen.getByRole("button", { name: "Open menu" });
      expect(screen.getByRole("main").contains(menuButton)).toBe(false);
      expect(screen.queryByRole("link", { name: "Notes" })).not.toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "Open command palette" }));
      expect(onOpen).toHaveBeenCalledTimes(1);

      await user.click(menuButton);
      const notesLink = await screen.findByRole("link", { name: "Notes" });
      expect(notesLink).toBeInTheDocument();

      await user.click(notesLink);
      expect(screen.queryByRole("link", { name: "Notes" })).not.toBeInTheDocument();
    } finally {
      Object.defineProperty(window, "innerWidth", {
        writable: true,
        configurable: true,
        value: originalInnerWidth,
      });
    }
  });
});
