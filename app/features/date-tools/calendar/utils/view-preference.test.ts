import { afterEach, describe, expect, it, vi } from "vitest";

import {
  readSavedCalendarSystem,
  readSavedCalendarView,
  saveCalendarSystem,
  saveCalendarView,
} from "./view-preference";

function mockWindowStorage(storage: {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}) {
  vi.stubGlobal("window", { localStorage: storage });
}

describe("view-preference", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("defaults to month and ad when window is unavailable (SSR)", () => {
    vi.stubGlobal("window", undefined);
    expect(readSavedCalendarView()).toBe("month");
    expect(readSavedCalendarSystem()).toBe("ad");
    expect(() => saveCalendarView("year")).not.toThrow();
    expect(() => saveCalendarSystem("bs")).not.toThrow();
  });

  it("reads valid saved views and calendar systems and falls back for invalid/legacy values", () => {
    const store = new Map<string, string>();
    mockWindowStorage({
      getItem: (key) => store.get(key) ?? null,
      setItem: (key, value) => {
        store.set(key, value);
      },
    });

    expect(readSavedCalendarView()).toBe("month");
    expect(readSavedCalendarSystem()).toBe("ad");

    saveCalendarView("year");
    expect(readSavedCalendarView()).toBe("year");
    saveCalendarView("month");
    expect(readSavedCalendarView()).toBe("month");

    // Legacy day/week values fall back cleanly to month.
    store.set("slate.calendar.view", "week");
    expect(readSavedCalendarView()).toBe("month");
    store.set("slate.calendar.view", "day");
    expect(readSavedCalendarView()).toBe("month");

    saveCalendarSystem("bs");
    expect(readSavedCalendarSystem()).toBe("bs");
    saveCalendarSystem("ad");
    expect(readSavedCalendarSystem()).toBe("ad");

    store.set("slate.calendar.system", "lunar");
    expect(readSavedCalendarSystem()).toBe("ad");
  });

  it("swallows localStorage access and write errors gracefully", () => {
    mockWindowStorage({
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        throw new Error("quota exceeded");
      },
    });

    expect(readSavedCalendarView()).toBe("month");
    expect(readSavedCalendarSystem()).toBe("ad");
    expect(() => saveCalendarView("year")).not.toThrow();
    expect(() => saveCalendarSystem("bs")).not.toThrow();
  });
});
