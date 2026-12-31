import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CalendarStatusBar } from "./calendar-status-bar";

describe("CalendarStatusBar", () => {
  it("shows compact AD date with single weekday and no NPT in AD mode", () => {
    render(
      <CalendarStatusBar
        selectedDate="2026-12-30"
        calendarSystem="ad"
        nowMinutes={19 * 60 + 50}
      />,
    );

    expect(screen.getByText("Dec 30, 2026 (Wed)")).toBeVisible();
    expect(screen.getByText("पुष १५, २०८३")).toBeVisible();
    expect(screen.getByText("19:50")).toBeVisible();
    expect(screen.queryByText(/NPT/)).not.toBeInTheDocument();
  });

  it("shows compact BS date with single weekday, Nepal holiday name, FY, and NPT suffix in BS mode", () => {
    render(
      <CalendarStatusBar
        selectedDate="2026-12-30"
        calendarSystem="bs"
        nowMinutes={16 * 60 + 35}
        todayIso="2026-12-30"
      />,
    );

    expect(screen.getByText("पुष १५, २०८३ (बुधबार)")).toBeVisible();
    expect(screen.getByText("Dec 30, 2026")).toBeVisible();
    expect(screen.queryByText("Today")).not.toBeInTheDocument();
    expect(screen.getByText("FY 2083/84")).toBeVisible();
    expect(screen.getByText("Tamu Lhosar")).toBeVisible();
    expect(screen.getByRole("button", { name: "Copy 2083-09-15" })).toBeVisible();
    expect(screen.getByText("16:35 NPT")).toBeVisible();
  });
});
