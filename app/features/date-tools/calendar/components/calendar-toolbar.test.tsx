import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { CalendarToolbar } from "./calendar-toolbar";

describe("CalendarToolbar", () => {
  it("renders heading, nav buttons, AD/BS switcher, and Month/Year switcher", async () => {
    const user = userEvent.setup();
    const onViewChange = vi.fn();
    const onCalendarSystemChange = vi.fn();
    const onPrevious = vi.fn();
    const onNext = vi.fn();
    const onToday = vi.fn();

    render(
      <CalendarToolbar
        view="month"
        calendarSystem="ad"
        anchorDate="2026-12-30"
        onViewChange={onViewChange}
        onCalendarSystemChange={onCalendarSystemChange}
        onPrevious={onPrevious}
        onNext={onNext}
        onToday={onToday}
      />,
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "December 2026" }),
    ).toBeVisible();
    expect(screen.getByText("Mangsir – Poush 2083")).toBeVisible();
    expect(screen.getByRole("button", { name: "Today" })).toHaveAttribute(
      "title",
      "Today (T)",
    );
    expect(screen.getByRole("button", { name: "Year" })).toHaveAttribute(
      "title",
      "Year view (Y)",
    );
    expect(screen.getByRole("button", { name: "AD" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "BS" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(screen.getByRole("button", { name: "Month" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await user.click(screen.getByRole("button", { name: "Today" }));
    await user.click(screen.getByRole("button", { name: "Previous month" }));
    await user.click(screen.getByRole("button", { name: "Next month" }));
    await user.click(screen.getByRole("button", { name: "BS" }));
    await user.click(screen.getByRole("button", { name: "Year" }));

    expect(onToday).toHaveBeenCalledTimes(1);
    expect(onPrevious).toHaveBeenCalledTimes(1);
    expect(onNext).toHaveBeenCalledTimes(1);
    expect(onCalendarSystemChange).toHaveBeenCalledWith("bs");
    expect(onViewChange).toHaveBeenCalledWith("year");
  });

  it("renders BS headings for month and year modes", () => {
    const { rerender } = render(
      <CalendarToolbar
        view="month"
        calendarSystem="bs"
        anchorDate="2026-12-30"
        onViewChange={vi.fn()}
        onCalendarSystemChange={vi.fn()}
        onPrevious={vi.fn()}
        onNext={vi.fn()}
        onToday={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "Poush 2083" }),
    ).toBeVisible();
    expect(screen.getByText("Dec 2026 – Jan 2027")).toBeVisible();

    rerender(
      <CalendarToolbar
        view="year"
        calendarSystem="bs"
        anchorDate="2026-12-30"
        onViewChange={vi.fn()}
        onCalendarSystemChange={vi.fn()}
        onPrevious={vi.fn()}
        onNext={vi.fn()}
        onToday={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "2083" }),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Previous year" })).toBeVisible();
  });
});
