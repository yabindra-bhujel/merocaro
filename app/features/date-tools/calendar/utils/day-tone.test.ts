import { describe, expect, it } from "vitest";

import { getCellTone, getWeekdayTone } from "./day-tone";

describe("day-tone", () => {
  it("uses Saturday as holiday tone in BS mode", () => {
    expect(getWeekdayTone(6, "bs")).toBe("holiday");
    expect(getWeekdayTone(0, "bs")).toBe("default");
    expect(getWeekdayTone(3, "bs")).toBe("default");
  });

  it("uses Sunday as holiday and Saturday as muted weekend in AD mode", () => {
    expect(getWeekdayTone(0, "ad")).toBe("holiday");
    expect(getWeekdayTone(6, "ad")).toBe("weekend");
    expect(getWeekdayTone(2, "ad")).toBe("default");
  });

  it("prioritizes public holiday over regular weekday tone", () => {
    expect(getCellTone(3, "Tamu Lhosar", "bs")).toBe("holiday");
    expect(getCellTone(6, undefined, "bs")).toBe("holiday");
    expect(getCellTone(3, undefined, "bs")).toBe("default");
  });
});
