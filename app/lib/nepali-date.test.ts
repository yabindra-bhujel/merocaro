import { beforeEach, describe, expect, it } from "vitest";

import {
  CALENDAR_SYSTEM_STORAGE_KEY,
  formatIsoParts,
  getBsDaysInMonth,
  getLocalTodayIso,
  parseBsDateToAdIso,
  parseIsoParts,
  readSavedCalendarSystem,
  toAdIso,
  toBsDate,
} from "./nepali-date";

describe("nepali-date shared helpers", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("reads saved calendar system preference safely", () => {
    expect(readSavedCalendarSystem()).toBe("ad");
    window.localStorage.setItem(CALENDAR_SYSTEM_STORAGE_KEY, "bs");
    expect(readSavedCalendarSystem()).toBe("bs");
  });

  it("parses/formats ISO parts and local today", () => {
    expect(parseIsoParts("2026-12-30")).toEqual({
      year: 2026,
      month: 12,
      day: 30,
    });
    expect(formatIsoParts(2026, 1, 5)).toBe("2026-01-05");
    expect(getLocalTodayIso(new Date(2026, 11, 30))).toBe("2026-12-30");
  });

  it("converts and validates BS dates accurately", () => {
    expect(toBsDate("2026-12-30")).toEqual({ year: 2083, month: 9, day: 15 });
    expect(toAdIso(2083, 9, 15)).toBe("2026-12-30");
    expect(getBsDaysInMonth(2083, 9)).toBeGreaterThanOrEqual(29);
    expect(getBsDaysInMonth(2083, 9)).toBeLessThanOrEqual(32);
    expect(parseBsDateToAdIso("2083-09-15")).toBe("2026-12-30");
    expect(parseBsDateToAdIso("2083-09-99")).toBeNull();
    expect(parseBsDateToAdIso("2083/09/15")).toBeNull();
  });
});
