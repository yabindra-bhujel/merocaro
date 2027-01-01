import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { buildWeekGridForSystem } from "../utils/nepali-calendar";
import { CalendarWeekList } from "./calendar-week-list";

describe("CalendarWeekList", () => {
  it("renders seven day rows, shows holidays, and selects a day", async () => {
    const user = userEvent.setup();
    const onSelectDate = vi.fn();
    const cells = buildWeekGridForSystem("2026-12-30", "bs", "2026-12-30");

    render(
      <CalendarWeekList
        cells={cells}
        calendarSystem="bs"
        selectedDate="2026-12-30"
        onSelectDate={onSelectDate}
      />,
    );

    expect(screen.getAllByRole("button")).toHaveLength(7);
    expect(screen.getByText("Tamu Lhosar")).toBeVisible();

    await user.click(screen.getByRole("button", { name: /2026-12-27/ }));
    expect(onSelectDate).toHaveBeenCalledWith("2026-12-27");
  });
});
