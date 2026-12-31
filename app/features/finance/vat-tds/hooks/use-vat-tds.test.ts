import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { NUMBER_FORMAT_STORAGE_KEY } from "../../utils/currency";
import { useVatTds } from "./use-vat-tds";

describe("useVatTds", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("initializes with saved format, Add VAT mode, and 1.5% service TDS", () => {
    window.localStorage.setItem(NUMBER_FORMAT_STORAGE_KEY, "intl");
    const { result } = renderHook(() => useVatTds());

    expect(result.current.numberFormat).toBe("intl");
    expect(result.current.form.vatMode).toBe("add");
    expect(result.current.form.amountRaw).toBe("100,000");
    expect(result.current.isDirty).toBe(false);
    expect(result.current.result.vatAmount).toBe(13_000);
    expect(result.current.result.tdsAmount).toBe(1_500);
    expect(result.current.result.netPayable).toBe(111_500);
  });

  it("updates VAT mode, TDS category, custom rate, and resets cleanly", () => {
    const { result } = renderHook(() => useVatTds());

    act(() => {
      result.current.updateField("vatMode", "none");
      result.current.updateField("amountRaw", "50,000");
      result.current.updateField("tdsCategoryId", "custom");
      result.current.updateField("customTdsRateRaw", "10");
    });

    expect(result.current.isDirty).toBe(true);
    expect(result.current.result.vatAmount).toBe(0);
    expect(result.current.result.tdsAmount).toBe(5_000);
    expect(result.current.result.netPayable).toBe(45_000);

    act(() => {
      result.current.reset();
    });

    expect(result.current.isDirty).toBe(false);
    expect(result.current.form.vatMode).toBe("add");
    expect(result.current.form.amountRaw).toBe("1,00,000");
    expect(result.current.form.tdsCategoryId).toBe("service-vat");
    expect(result.current.form.customTdsRateRaw).toBe("");
  });

  it("auto-switches VAT mode to none for non-VAT categories and preserves mode otherwise", () => {
    const { result } = renderHook(() => useVatTds());
    expect(result.current.form.vatMode).toBe("add");

    act(() => {
      result.current.selectTdsCategory("dividend");
    });
    expect(result.current.form.tdsCategoryId).toBe("dividend");
    expect(result.current.form.vatMode).toBe("none");
    expect(result.current.result.vatAmount).toBe(0);
    expect(result.current.result.tdsAmount).toBe(5_000);

    // Selecting a VAT-compatible category keeps the user's current VAT mode.
    act(() => {
      result.current.updateField("vatMode", "extract");
      result.current.selectTdsCategory("contract");
    });
    expect(result.current.form.tdsCategoryId).toBe("contract");
    expect(result.current.form.vatMode).toBe("extract");
  });
});
