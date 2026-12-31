import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useCalendarState } from "./use-calendar-state";

describe("useCalendarState", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-30T10:50:00.000Z"));
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    window.localStorage.clear();
  });

  it("initializes from saved preferences and persists view/system changes", () => {
    window.localStorage.setItem("slate.calendar.view", "year");
    window.localStorage.setItem("slate.calendar.system", "bs");

    const { result } = renderHook(() => useCalendarState());

    expect(result.current.view).toBe("year");
    expect(result.current.calendarSystem).toBe("bs");
    expect(result.current.month).toEqual({ year: 2083, month: 9 });
    expect(result.current.nowMinutes).toBe(16 * 60 + 35); // NPT

    act(() => {
      result.current.setView("month");
      result.current.setCalendarSystem("ad");
    });

    expect(window.localStorage.getItem("slate.calendar.view")).toBe("month");
    expect(window.localStorage.getItem("slate.calendar.system")).toBe("ad");
    expect(result.current.month).toEqual({ year: 2026, month: 12 });
  });

  it("navigates prev, next, today, openMonth, and selectDay cleanly", () => {
    const { result } = renderHook(() => useCalendarState());

    act(() => {
      result.current.goToNext();
    });
    expect(result.current.month).toEqual({ year: 2027, month: 1 });

    act(() => {
      result.current.goToPrevious();
    });
    expect(result.current.month).toEqual({ year: 2026, month: 12 });

    act(() => {
      result.current.openMonth(2027, 5);
    });
    expect(result.current.view).toBe("month");
    expect(result.current.month).toEqual({ year: 2027, month: 5 });

    act(() => {
      result.current.selectDay("2027-05-14");
    });
    expect(result.current.selectedDate).toBe("2027-05-14");
    expect(result.current.anchorDate).toBe("2027-05-14");
    expect(result.current.view).toBe("month");

    act(() => {
      result.current.goToToday();
    });
    expect(result.current.selectedDate).toBe(result.current.todayIso);
    expect(result.current.anchorDate).toBe(result.current.todayIso);
  });

  it("refreshes nowMinutes every 60 seconds and updates when switching to BS", () => {
    const { result } = renderHook(() => useCalendarState());
    const initialMinutes = result.current.nowMinutes;

    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(result.current.nowMinutes).toBe((initialMinutes + 1) % 1440);

    act(() => {
      result.current.setCalendarSystem("bs");
    });
    expect(result.current.nowMinutes).toBe(16 * 60 + 36);
  });
});
