import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { NUMBER_FORMAT_STORAGE_KEY } from "../../utils/currency";
import { useEmi } from "./use-emi";

describe("useEmi", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("initializes with saved format, default loan values, and yearly schedule", () => {
    window.localStorage.setItem(NUMBER_FORMAT_STORAGE_KEY, "intl");
    const { result } = renderHook(() => useEmi());

    expect(result.current.numberFormat).toBe("intl");
    expect(result.current.form.principalRaw).toBe("1,000,000");
    expect(result.current.form.rateRaw).toBe("10.5");
    expect(result.current.form.tenureRaw).toBe("10");
    expect(result.current.form.tenureUnit).toBe("years");
    expect(result.current.scheduleView).toBe("yearly");
    expect(result.current.isDirty).toBe(false);
    expect(result.current.result.monthlyEmi).toBe(13_493.5);
  });

  it("auto-formats principal, converts tenure between years and months, and resets cleanly", () => {
    const { result } = renderHook(() => useEmi());

    act(() => {
      result.current.updateField("principalRaw", "2000000");
      result.current.setTenureUnit("months");
    });
    expect(result.current.isDirty).toBe(true);
    expect(result.current.form.principalRaw).toBe("20,00,000");
    expect(result.current.form.tenureUnit).toBe("months");
    expect(result.current.form.tenureRaw).toBe("120");
    expect(result.current.result.monthlyEmi).toBe(26_987);

    act(() => {
      result.current.setTenureUnit("years");
    });
    expect(result.current.form.tenureRaw).toBe("10");

    // Non-numeric tenure stays untouched when toggling unit.
    act(() => {
      result.current.updateField("tenureRaw", "abc");
      result.current.setTenureUnit("months");
    });
    expect(result.current.form.tenureRaw).toBe("abc");

    act(() => {
      result.current.reset();
    });
    expect(result.current.isDirty).toBe(false);
    expect(result.current.form.principalRaw).toBe("10,00,000");
    expect(result.current.form.tenureRaw).toBe("10");
    expect(result.current.form.tenureUnit).toBe("years");
  });
});
