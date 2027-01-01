import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import * as printModule from "~/lib/print";

import { useInvoicePrintBridge } from "./use-invoice-print-bridge";

describe("useInvoicePrintBridge", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("registers beforeprint and afterprint while active", () => {
    const mountSpy = vi.spyOn(printModule, "mountInvoicePrintRoot");
    const unmountSpy = vi.spyOn(printModule, "unmountInvoicePrintRoot");
    const addSpy = vi.spyOn(window, "addEventListener");
    const removeSpy = vi.spyOn(window, "removeEventListener");

    const { unmount } = renderHook(() => useInvoicePrintBridge(true));

    expect(addSpy).toHaveBeenCalledWith("beforeprint", expect.any(Function));
    expect(addSpy).toHaveBeenCalledWith("afterprint", expect.any(Function));

    const beforeHandler = addSpy.mock.calls.find(
      (call) => String(call[0]) === "beforeprint",
    )?.[1] as () => void;
    const afterHandler = addSpy.mock.calls.find(
      (call) => String(call[0]) === "afterprint",
    )?.[1] as () => void;

    beforeHandler();
    expect(mountSpy).toHaveBeenCalled();

    afterHandler();
    expect(unmountSpy).toHaveBeenCalled();

    unmount();
    expect(removeSpy).toHaveBeenCalledWith("beforeprint", beforeHandler);
    expect(removeSpy).toHaveBeenCalledWith("afterprint", afterHandler);
    expect(unmountSpy).toHaveBeenCalled();
  });

  it("does nothing when inactive", () => {
    const addSpy = vi.spyOn(window, "addEventListener");
    renderHook(() => useInvoicePrintBridge(false));
    expect(addSpy).not.toHaveBeenCalled();
  });
});
