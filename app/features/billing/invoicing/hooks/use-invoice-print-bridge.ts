import { useEffect } from "react";

import { mountInvoicePrintRoot, unmountInvoicePrintRoot } from "~/lib/print";

/** Keeps Cmd/Ctrl+P working on the invoice detail page (same clone path as Print / PDF). */
export function useInvoicePrintBridge(active: boolean): void {
  useEffect(() => {
    if (!active || typeof window === "undefined") {
      return;
    }

    const onBeforePrint = () => {
      mountInvoicePrintRoot();
    };
    const onAfterPrint = () => {
      unmountInvoicePrintRoot();
    };

    window.addEventListener("beforeprint", onBeforePrint);
    window.addEventListener("afterprint", onAfterPrint);

    return () => {
      window.removeEventListener("beforeprint", onBeforePrint);
      window.removeEventListener("afterprint", onAfterPrint);
      unmountInvoicePrintRoot();
    };
  }, [active]);
}
