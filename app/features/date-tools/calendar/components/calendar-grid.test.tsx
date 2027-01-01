import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { buildMonthGrid } from "../utils/date-grid";
import { buildBsMonthGrid } from "../utils/nepali-calendar";
import { CalendarGrid } from "./calendar-grid";

describe("CalendarGrid and CalendarDayCell", () => {
  it("renders weekday headers with calm AD weekend colors, marks selected day, and invokes onSelectDate", async () => {
    const user = userEvent.setup();
    const onSelectDate = vi.fn();
    const cells = buildMonthGrid({ year: 2026, month: 12 }, "2026-12-30");

    render(
      <CalendarGrid
        cells={cells}
        calendarSystem="ad"
        selectedDate="2026-12-15"
        onSelectDate={onSelectDate}
      />,
    );

    expect(screen.getByText("Sun").className).toContain("text-rose-600");
    expect(screen.getByText("Sat").className).toContain("text-muted-foreground");
    expect(screen.getByText("Sat").className).not.toContain("text-sky-600");

    expect(screen.getByRole("button", { name: "2026-12-15" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "2026-12-30" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );

    await user.click(screen.getByRole("button", { name: "2026-12-20" }));
    expect(onSelectDate).toHaveBeenCalledWith("2026-12-20");
  });

  it("renders BS holidays on a clean white cell without rose background tint", () => {
    const bsCells = buildBsMonthGrid({ year: 2083, month: 9 }, "2026-12-30");

    const { container } = render(
      <CalendarGrid
        cells={bsCells}
        calendarSystem="bs"
        selectedDate="2026-12-30"
        onSelectDate={vi.fn()}
      />,
    );

    expect(screen.getByText("Sat").className).toContain("text-rose-600");
    expect(screen.getByText("Sun").className).not.toContain("text-rose-600");

    const holidayLabel = screen.getByText("Tamu Lhosar");
    expect(holidayLabel).toBeVisible();
    expect(holidayLabel.closest("button")?.className).toContain("bg-background");
    expect(holidayLabel.closest("button")?.className).not.toContain("bg-rose-50/45");

    expect(screen.getByText("Jan 1")).toBeVisible();
    const expectedRowClass = bsCells.length <= 35 ? "md:grid-rows-5" : "md:grid-rows-6";
    expect(container.querySelector(`[class*="${expectedRowClass}"]`)).not.toBeNull();
  });
});
