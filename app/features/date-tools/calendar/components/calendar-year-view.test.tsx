import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { BS_MONTH_NAMES } from "../utils/nepali-calendar";
import { CalendarYearView } from "./calendar-year-view";

describe("CalendarYearView", () => {
  it("renders 12 AD months and handles month and day selection", async () => {
    const user = userEvent.setup();
    const onSelectMonth = vi.fn();
    const onSelectDay = vi.fn();

    render(
      <CalendarYearView
        year={2026}
        calendarSystem="ad"
        todayIso="2026-12-30"
        selectedDate="2026-12-30"
        onSelectMonth={onSelectMonth}
        onSelectDay={onSelectDay}
      />,
    );

    expect(screen.getByRole("button", { name: "January" })).toBeVisible();
    expect(screen.getByRole("button", { name: "December" })).toBeVisible();

    await user.click(screen.getByRole("button", { name: "March" }));
    expect(onSelectMonth).toHaveBeenCalledWith(2026, 3);

    await user.click(screen.getAllByRole("button", { name: /2026-12-30/ })[0]);
    expect(onSelectDay).toHaveBeenCalledWith("2026-12-30");
  });

  it("renders all 12 Nepali BS month names in BS mode", async () => {
    const user = userEvent.setup();
    const onSelectMonth = vi.fn();

    render(
      <CalendarYearView
        year={2083}
        calendarSystem="bs"
        todayIso="2026-12-30"
        selectedDate="2026-12-30"
        onSelectMonth={onSelectMonth}
        onSelectDay={vi.fn()}
      />,
    );

    for (const monthName of BS_MONTH_NAMES) {
      expect(screen.getByRole("button", { name: monthName })).toBeVisible();
    }

    await user.click(screen.getByRole("button", { name: "Poush" }));
    expect(onSelectMonth).toHaveBeenCalledWith(2083, 9);
  });

  it("switches to Fiscal Year view (Shrawan–Asar) with day counts and AD ranges", async () => {
    const user = userEvent.setup();
    const onSelectMonth = vi.fn();

    render(
      <CalendarYearView
        year={2083}
        calendarSystem="bs"
        todayIso="2026-12-30"
        selectedDate="2026-12-30"
        onSelectMonth={onSelectMonth}
        onSelectDay={vi.fn()}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Fiscal Year" }));

    expect(screen.getByText("FY 2083/84")).toBeVisible();
    expect(screen.getByText(/Shrawan 2083 – Asar 2084/)).toBeVisible();
    expect(screen.getByText(/365 days|366 days/)).toBeVisible();

    await user.click(screen.getByRole("button", { name: /Baisakh 2084/ }));
    expect(onSelectMonth).toHaveBeenCalledWith(2084, 1);
  });
});
