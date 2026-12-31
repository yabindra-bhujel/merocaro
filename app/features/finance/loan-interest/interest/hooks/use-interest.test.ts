import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CALENDAR_SYSTEM_STORAGE_KEY } from "~/lib/nepali-date";
import { NUMBER_FORMAT_STORAGE_KEY } from "../../../utils/currency";
import { useInterest } from "./use-interest";

describe("useInterest", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date(2026, 11, 31, 12, 0, 0));
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    window.localStorage.clear();
  });

  it("initializes defaults, formats principal, converts rate units, and resets cleanly", () => {
    window.localStorage.setItem(NUMBER_FORMAT_STORAGE_KEY, "intl");
    const { result } = renderHook(() => useInterest());

    expect(result.current.numberFormat).toBe("intl");
    expect(result.current.form.principalRaw).toBe("100,000");
    expect(result.current.isDirty).toBe(false);
    expect(result.current.result.interestAmount).toBe(12_000);

    act(() => {
      result.current.updateField("principalRaw", "200000");
      result.current.setRateUnit("monthly_per_100");
    });
    expect(result.current.isDirty).toBe(true);
    expect(result.current.form.principalRaw).toBe("200,000");
    expect(result.current.form.rateRaw).toBe("1");
    expect(result.current.result.annualRatePercent).toBe(12);
    expect(result.current.result.interestAmount).toBe(24_000);

    act(() => {
      result.current.setRateUnit("annual_percent");
    });
    expect(result.current.form.rateRaw).toBe("12");

    act(() => {
      result.current.reset();
    });
    expect(result.current.isDirty).toBe(false);
    expect(result.current.form.principalRaw).toBe("100,000");
    expect(result.current.form.rateUnit).toBe("annual_percent");
  });

  it("computes interest from BS date ranges and reports invalid or reversed dates", () => {
    window.localStorage.setItem(CALENDAR_SYSTEM_STORAGE_KEY, "bs");
    const { result } = renderHook(() => useInterest());

    act(() => {
      result.current.updateField("periodMode", "dates");
      result.current.updateField("startDateRaw", "2083-01-01");
      result.current.updateField("endDateRaw", "2083-01-11");
    });
    expect(result.current.dateError).toBeNull();
    expect(result.current.totalDays).toBe(10);

    act(() => {
      result.current.updateField("endDateRaw", "2082-12-01");
    });
    expect(result.current.dateError).toBe(
      "End date must be on or after start date.",
    );
    expect(result.current.result.interestAmount).toBe(0);

    act(() => {
      // Poush 2083 has 30 days, so day 32 must be rejected.
      result.current.updateField("endDateRaw", "2083-09-32");
    });
    expect(result.current.dateError).toBe(
      "Enter valid BS dates (YYYY-MM-DD).",
    );
  });
});
