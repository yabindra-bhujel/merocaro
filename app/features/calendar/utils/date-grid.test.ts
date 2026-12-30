import { describe, expect, it } from "vitest";

import {
  buildMonthGrid,
  formatCompactAdDate,
  formatDayHeading,
  formatIsoDate,
  formatMinutesAsClock,
  formatMonthLabel,
  formatMonthName,
  formatShortWeekday,
  formatViewHeading,
  getMonthFromDate,
  pad2,
  parseIsoDate,
  shiftAnchorDate,
  shiftMonth,
  WEEKDAY_LABELS,
} from "./date-grid";

describe("date-grid", () => {
  it("exposes 7 weekday labels", () => {
    expect(WEEKDAY_LABELS).toEqual([
      "Sun",
      "Mon",
      "Tue",
      "Wed",
      "Thu",
      "Fri",
      "Sat",
    ]);
  });

  it("pads and formats ISO dates without timezone drift", () => {
    expect(pad2(3)).toBe("03");
    expect(pad2(12)).toBe("12");
    expect(formatIsoDate(2026, 1, 5)).toBe("2026-01-05");
    expect(parseIsoDate("2026-12-30")).toEqual({
      year: 2026,
      month: 12,
      day: 30,
    });
    expect(getMonthFromDate("2026-12-30")).toEqual({ year: 2026, month: 12 });
  });

  it("shifts months across year boundaries in both directions", () => {
    expect(shiftMonth({ year: 2026, month: 12 }, 1)).toEqual({
      year: 2027,
      month: 1,
    });
    expect(shiftMonth({ year: 2026, month: 1 }, -1)).toEqual({
      year: 2025,
      month: 12,
    });
    expect(shiftMonth({ year: 2026, month: 1 }, -13)).toEqual({
      year: 2024,
      month: 12,
    });
  });

  it("shifts anchor dates for month and year with day clamping", () => {
    expect(shiftAnchorDate("2026-01-31", "month", 1)).toBe("2026-02-28");
    expect(shiftAnchorDate("2024-01-31", "month", 1)).toBe("2024-02-29");
    expect(shiftAnchorDate("2024-02-29", "year", 1)).toBe("2025-02-28");
  });

  it("formats view, month, day, and clock labels", () => {
    expect(formatViewHeading("2026-12-30", "month")).toBe("December 2026");
    expect(formatViewHeading("2026-12-30", "year")).toBe("2026");
    expect(formatMonthLabel({ year: 2026, month: 12 })).toBe("December 2026");
    expect(formatMonthName(2026, 3)).toBe("March");
    expect(formatDayHeading("2026-12-30")).toBe(
      "Wednesday, December 30, 2026",
    );
    expect(formatCompactAdDate("2026-12-30")).toBe("Dec 30, 2026");
    expect(formatShortWeekday("2026-12-30")).toBe("Wed");
    expect(formatMinutesAsClock(0)).toBe("00:00");
    expect(formatMinutesAsClock(16 * 60 + 35)).toBe("16:35");
    expect(formatMinutesAsClock(-15)).toBe("23:45");
  });

  it("builds a 42-cell month grid marking current-month days and today", () => {
    const cells = buildMonthGrid({ year: 2026, month: 12 }, "2026-12-30");
    expect(cells).toHaveLength(42);
    expect(cells[0]).toEqual({
      date: "2026-11-29",
      day: 29,
      weekday: 0,
      inCurrentMonth: false,
      isToday: false,
    });
    expect(cells.filter((cell) => cell.inCurrentMonth)).toHaveLength(31);
    expect(cells.find((cell) => cell.date === "2026-12-30")?.isToday).toBe(true);
    expect(cells.filter((cell) => cell.isToday)).toHaveLength(1);
    expect(cells[41].date).toBe("2027-01-09");
  });
});
