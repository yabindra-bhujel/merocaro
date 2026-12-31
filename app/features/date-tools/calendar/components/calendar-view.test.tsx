import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CalendarView } from "./calendar-view";

describe("CalendarView", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date("2026-12-30T10:50:00.000Z"));
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    window.localStorage.clear();
  });

  it("switches between AD/BS and Month/Year, selects dates, and handles shortcuts", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<CalendarView />);

    expect(
      screen.getByRole("heading", { level: 1, name: "December 2026" }),
    ).toBeVisible();

    await user.click(screen.getByRole("button", { name: "2026-12-15" }));
    expect(screen.getByText("Dec 15, 2026 (Tue)")).toBeVisible();
    expect(screen.getByText("मंसिर २९, २०८३")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "BS" }));
    expect(
      screen.getByRole("heading", { level: 1, name: "Poush 2083" }),
    ).toBeVisible();
    expect(screen.getByText("Dec 2026 – Jan 2027")).toBeVisible();
    expect(screen.getByText("16:35 NPT")).toBeVisible();

    fireEvent.keyDown(window, { key: "y" });
    expect(
      screen.getByRole("heading", { level: 1, name: "2083" }),
    ).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Baisakh" }));
    expect(
      screen.getByRole("heading", { level: 1, name: "Baisakh 2083" }),
    ).toBeVisible();

    fireEvent.keyDown(window, { key: "t" });
    expect(
      screen.getByRole("heading", { level: 1, name: "Poush 2083" }),
    ).toBeVisible();
  });
});
