import { describe, expect, it } from "vitest";

import { getBsDaysInMonth, toBsDate } from "~/lib/nepali-date";

import { resolveRecurringDateAdIso } from "./recurring-date";

describe("resolveRecurringDateAdIso", () => {
  it("clamps AD day-of-month to February length", () => {
    expect(
      resolveRecurringDateAdIso(31, { year: 2026, month: 2 }, "ad"),
    ).toBe("2026-02-28");
    expect(
      resolveRecurringDateAdIso(31, { year: 2024, month: 2 }, "ad"),
    ).toBe("2024-02-29");
  });

  it("clamps BS day-of-month to the actual BS month length", () => {
    const maxDay = getBsDaysInMonth(2083, 9);
    const adIso = resolveRecurringDateAdIso(32, { year: 2083, month: 9 }, "bs");
    expect(toBsDate(adIso)).toEqual({ year: 2083, month: 9, day: maxDay });
  });
});
