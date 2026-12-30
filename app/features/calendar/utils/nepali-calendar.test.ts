import { describe, expect, it } from "vitest";

import {
  BS_MONTH_NAMES,
  buildBsMonthGrid,
  buildMonthGridForSystem,
  formatBsDayHeading,
  formatBsMonthLabel,
  formatBsMonthName,
  formatCompactBsDate,
  formatDayHeadingForSystem,
  formatHeadingForSystem,
  formatMonthNameForSystem,
  getBsDaysInMonth,
  getCurrentMinutesForSystem,
  getDisplayMonth,
  getDisplayYear,
  getMonthStartAdIso,
  getNowInTimeZone,
  getTodayIsoForSystem,
  NEPAL_TIME_ZONE,
  shiftAnchorDateForSystem,
  toAdIso,
  toBsDate,
} from "./nepali-calendar";

describe("nepali-calendar", () => {
  it("exposes all 12 Nepali BS month names", () => {
    expect(BS_MONTH_NAMES).toHaveLength(12);
    expect(BS_MONTH_NAMES[0]).toBe("Baisakh");
    expect(BS_MONTH_NAMES[8]).toBe("Poush");
    expect(BS_MONTH_NAMES[11]).toBe("Chaitra");
  });

  it("converts AD <-> BS accurately and round-trips", () => {
    expect(toBsDate("2026-12-30")).toEqual({
      year: 2083,
      month: 9,
      day: 15,
    });
    expect(toAdIso(2083, 9, 15)).toBe("2026-12-30");
  });

  it("computes valid BS month lengths (29 to 32 days)", () => {
    for (let month = 1; month <= 12; month++) {
      const days = getBsDaysInMonth(2083, month);
      expect(days).toBeGreaterThanOrEqual(29);
      expect(days).toBeLessThanOrEqual(32);
    }
  });

  it("formats BS month names, labels, and day headings", () => {
    expect(formatBsMonthName(9)).toBe("Poush");
    expect(formatBsMonthLabel({ year: 2083, month: 9 })).toBe("Poush 2083");
    expect(formatBsDayHeading("2026-12-30")).toBe("Wednesday, Poush 15, 2083");
    expect(formatCompactBsDate("2026-12-30")).toBe("Poush 15, 2083");
    expect(formatMonthNameForSystem(2083, 9, "bs")).toBe("Poush");
    expect(formatMonthNameForSystem(2026, 12, "ad")).toBe("December");
    expect(formatDayHeadingForSystem("2026-12-30", "bs")).toBe(
      "Wednesday, Poush 15, 2083",
    );
    expect(formatDayHeadingForSystem("2026-12-30", "ad")).toBe(
      "Wednesday, December 30, 2026",
    );
  });

  it("builds a complete BS month grid with canonical AD dates and AD secondary hints", () => {
    const cells = buildBsMonthGrid({ year: 2083, month: 9 }, "2026-12-30");
    expect(cells.length === 35 || cells.length === 42).toBe(true);

    const poush15 = cells.find((cell) => cell.date === "2026-12-30");
    expect(poush15).toMatchObject({
      date: "2026-12-30",
      day: 15,
      inCurrentMonth: true,
      isToday: true,
      secondaryLabel: "30",
    });

    const jan1 = cells.find((cell) => cell.date === "2027-01-01");
    expect(jan1?.secondaryLabel).toBe("Jan 1");

    const currentMonthDays = cells.filter((cell) => cell.inCurrentMonth);
    expect(currentMonthDays).toHaveLength(getBsDaysInMonth(2083, 9));
  });

  it("dispatches display values, grid, start date, and headings by calendar system", () => {
    expect(getDisplayMonth("2026-12-30", "bs")).toEqual({
      year: 2083,
      month: 9,
    });
    expect(getDisplayMonth("2026-12-30", "ad")).toEqual({
      year: 2026,
      month: 12,
    });
    expect(getDisplayYear("2026-12-30", "bs")).toBe(2083);
    expect(getDisplayYear("2026-12-30", "ad")).toBe(2026);
    expect(getMonthStartAdIso(2083, 9, "bs")).toBe(toAdIso(2083, 9, 1));
    expect(getMonthStartAdIso(2026, 12, "ad")).toBe("2026-12-01");

    expect(
      buildMonthGridForSystem({ year: 2083, month: 9 }, "bs", "2026-12-30").some(
        (c) => c.date === "2026-12-30" && c.day === 15,
      ),
    ).toBe(true);

    expect(formatHeadingForSystem("2026-12-30", "month", "bs")).toBe(
      "Poush 2083",
    );
    expect(formatHeadingForSystem("2026-12-30", "year", "bs")).toBe("2083");
    expect(formatHeadingForSystem("2026-12-30", "month", "ad")).toBe(
      "December 2026",
    );
  });

  it("shifts anchor dates across BS months and years", () => {
    const nextMonthAd = shiftAnchorDateForSystem(
      "2026-12-30",
      "month",
      "bs",
      1,
    );
    expect(toBsDate(nextMonthAd)).toMatchObject({ year: 2083, month: 10 });

    const nextYearAd = shiftAnchorDateForSystem("2026-12-30", "year", "bs", 1);
    expect(toBsDate(nextYearAd).year).toBe(2084);
  });

  it("computes Nepal time (UTC+5:45) and today date for BS mode", () => {
    const instant = new Date("2026-12-30T10:50:00.000Z");
    const nepal = getNowInTimeZone(NEPAL_TIME_ZONE, instant);
    expect(nepal.date).toBe("2026-12-30");
    expect(nepal.minutesOfDay).toBe(16 * 60 + 35);

    const crossMidnight = new Date("2026-12-30T18:00:00.000Z");
    expect(getTodayIsoForSystem("bs", crossMidnight)).toBe("2026-12-30");
    expect(getCurrentMinutesForSystem("bs", crossMidnight)).toBe(23 * 60 + 45);
  });
});
