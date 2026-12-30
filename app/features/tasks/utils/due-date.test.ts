import { beforeEach, describe, expect, it } from "vitest";

import {
  formatDueDateForSystem,
  getBsDaysInMonth,
  getBsYearOptions,
  readCalendarSystem,
  toAdIso,
  toBsDate,
} from "./due-date";

describe("due-date utils", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("reads calendar system preference from localStorage and defaults to ad", () => {
    expect(readCalendarSystem()).toBe("ad");
    window.localStorage.setItem("slate.calendar.system", "bs");
    expect(readCalendarSystem()).toBe("bs");
  });

  it("converts between AD and BS dates accurately", () => {
    expect(toBsDate("2026-12-30")).toEqual({ year: 2083, month: 9, day: 15 });
    expect(toAdIso(2083, 9, 15)).toBe("2026-12-30");
    expect(getBsDaysInMonth(2083, 9)).toBeGreaterThanOrEqual(29);
    expect(getBsDaysInMonth(2083, 9)).toBeLessThanOrEqual(32);
    expect(getBsYearOptions("2026-12-30")).toContain(2083);
  });

  it("formats due dates according to calendar system", () => {
    expect(formatDueDateForSystem("2026-12-30", "2026-12-30", "ad")).toBe(
      "Today",
    );
    expect(formatDueDateForSystem("2026-12-30", "2026-12-30", "bs")).toBe(
      "Today",
    );
    expect(formatDueDateForSystem("2027-01-05", "2026-12-30", "ad")).toBe(
      "Jan 5",
    );
    expect(formatDueDateForSystem("2027-01-15", "2026-12-30", "bs")).toBe(
      "Mag 1",
    );
  });
});
