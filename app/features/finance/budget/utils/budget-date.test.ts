import { beforeEach, describe, expect, it } from "vitest";

import {
  formatPeriodKey,
  formatPeriodLabel,
  formatShortEntryDate,
  getDefaultDateForPeriod,
  getPeriodForDate,
  isDateInPeriod,
  parseBsDateToAdIso,
  readBudgetCalendarSystem,
  shiftPeriod,
} from "./budget-date";

describe("budget-date", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("reads calendar system preference from localStorage", () => {
    expect(readBudgetCalendarSystem()).toBe("ad");
    window.localStorage.setItem("slate.calendar.system", "bs");
    expect(readBudgetCalendarSystem()).toBe("bs");
  });

  it("handles AD and BS period conversions, labels, and shifting", () => {
    expect(getPeriodForDate("2026-12-30", "ad")).toEqual({ year: 2026, month: 12 });
    expect(getPeriodForDate("2026-12-30", "bs")).toEqual({ year: 2083, month: 9 });
    expect(formatPeriodKey({ year: 2083, month: 9 }, "bs")).toBe("bs-2083-09");
    expect(formatPeriodLabel({ year: 2083, month: 9 }, "bs")).toBe("Poush 2083");
    expect(formatPeriodLabel({ year: 2026, month: 12 }, "ad")).toBe("December 2026");
    expect(shiftPeriod({ year: 2083, month: 12 }, 1)).toEqual({ year: 2084, month: 1 });
    expect(shiftPeriod({ year: 2083, month: 1 }, -1)).toEqual({ year: 2082, month: 12 });
  });

  it("matches dates within periods and formats short labels", () => {
    expect(isDateInPeriod("2026-12-30", { year: 2083, month: 9 }, "bs")).toBe(true);
    expect(isDateInPeriod("2027-01-15", { year: 2083, month: 9 }, "bs")).toBe(false);
    expect(getDefaultDateForPeriod({ year: 2083, month: 9 }, "bs", "2026-12-30")).toBe(
      "2026-12-30",
    );
    expect(getDefaultDateForPeriod({ year: 2083, month: 10 }, "bs", "2026-12-30")).toBe(
      "2027-01-15",
    );
    expect(formatShortEntryDate("2026-12-30", "bs")).toBe("2083-09-15");
    expect(formatShortEntryDate("2026-12-30", "ad")).toBe("2026-12-30");
    expect(parseBsDateToAdIso("2083-09-15")).toBe("2026-12-30");
    expect(parseBsDateToAdIso("2083-09-99")).toBeNull();
    expect(parseBsDateToAdIso("2083/09/15")).toBeNull();
  });
});
