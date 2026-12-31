/** DOM ids / attributes for invoice PDF (see `app/app.css` @media print). */
export const INVOICE_PRINT_ROOT_ID = "invoice-print-root";
export const INVOICE_PRINT_SOURCE_SELECTOR = '[data-merocaro-invoice-print="source"]';
export const INVOICE_PRINT_CLONE_ATTR = "data-merocaro-invoice-print";
export const INVOICE_PRINT_CLONE_VALUE = "clone";

function queryPrintSource(): HTMLElement | null {
  if (typeof document === "undefined") {
    return null;
  }
  return document.querySelector(INVOICE_PRINT_SOURCE_SELECTOR);
}

function removePrintRoot(): void {
  document.getElementById(INVOICE_PRINT_ROOT_ID)?.remove();
}

/** Clone the live A4 preview onto `body` so print is not clipped by the app shell. */
export function mountInvoicePrintRoot(): boolean {
  const source = queryPrintSource();
  if (!source) {
    return false;
  }

  removePrintRoot();

  const root = document.createElement("div");
  root.id = INVOICE_PRINT_ROOT_ID;

  const clone = source.cloneNode(true) as HTMLElement;
  clone.removeAttribute("id");
  clone.setAttribute(INVOICE_PRINT_CLONE_ATTR, INVOICE_PRINT_CLONE_VALUE);

  root.appendChild(clone);
  document.body.appendChild(root);
  return true;
}

export function unmountInvoicePrintRoot(): void {
  removePrintRoot();
}

export function printInvoicePreview(printFn: () => void = () => window.print()): void {
  if (typeof window === "undefined") {
    return;
  }

  const mounted = mountInvoicePrintRoot();
  if (!mounted) {
    printFn();
    return;
  }

  const cleanup = () => {
    unmountInvoicePrintRoot();
  };

  window.addEventListener("afterprint", cleanup, { once: true });
  printFn();
}
