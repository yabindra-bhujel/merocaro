import { afterEach, describe, expect, it, vi } from "vitest";

import {
  INVOICE_PRINT_CLONE_ATTR,
  INVOICE_PRINT_CLONE_VALUE,
  INVOICE_PRINT_ROOT_ID,
  mountInvoicePrintRoot,
  printInvoicePreview,
  unmountInvoicePrintRoot,
} from "./print";

describe("invoice print root", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("mountInvoicePrintRoot returns false when no source node exists", () => {
    expect(mountInvoicePrintRoot()).toBe(false);
    expect(document.getElementById(INVOICE_PRINT_ROOT_ID)).toBeNull();
  });

  it("clones the source preview without duplicating element id", () => {
    document.body.innerHTML = `
      <div id="app">
        <article id="invoice-print-area" data-merocaro-invoice-print="source">Invoice body</article>
      </div>
    `;

    expect(mountInvoicePrintRoot()).toBe(true);

    const root = document.getElementById(INVOICE_PRINT_ROOT_ID);
    expect(root).not.toBeNull();
    expect(root?.textContent).toBe("Invoice body");

    const clones = document.querySelectorAll(
      `[${INVOICE_PRINT_CLONE_ATTR}="${INVOICE_PRINT_CLONE_VALUE}"]`,
    );
    expect(clones).toHaveLength(1);
    expect(clones[0]?.id).toBe("");

    expect(document.querySelectorAll("#invoice-print-area")).toHaveLength(1);
  });

  it("replaces an existing print root on remount", () => {
    document.body.innerHTML = '<article data-merocaro-invoice-print="source">v1</article>';

    mountInvoicePrintRoot();
    document.querySelector('[data-merocaro-invoice-print="source"]')!.textContent = "v2";
    mountInvoicePrintRoot();

    expect(document.querySelectorAll(`#${INVOICE_PRINT_ROOT_ID}`)).toHaveLength(1);
    expect(document.getElementById(INVOICE_PRINT_ROOT_ID)?.textContent).toBe("v2");
  });

  it("unmountInvoicePrintRoot removes the print root", () => {
    document.body.innerHTML = '<article data-merocaro-invoice-print="source">x</article>';
    mountInvoicePrintRoot();
    unmountInvoicePrintRoot();
    expect(document.getElementById(INVOICE_PRINT_ROOT_ID)).toBeNull();
  });

  it("printInvoicePreview mounts, invokes print, and cleans up on afterprint", () => {
    document.body.innerHTML = '<article data-merocaro-invoice-print="source">Print me</article>';
    const printFn = vi.fn();

    printInvoicePreview(printFn);

    expect(printFn).toHaveBeenCalledTimes(1);
    expect(document.getElementById(INVOICE_PRINT_ROOT_ID)).not.toBeNull();

    window.dispatchEvent(new Event("afterprint"));
    expect(document.getElementById(INVOICE_PRINT_ROOT_ID)).toBeNull();
  });

  it("printInvoicePreview calls print even when mount fails", () => {
    const printFn = vi.fn();
    printInvoicePreview(printFn);
    expect(printFn).toHaveBeenCalledTimes(1);
  });
});
