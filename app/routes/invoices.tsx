import { InvoicesIndexView } from "~/features/invoicing";
import { buildPageMeta } from "~/lib/seo";

export function meta() {
  return buildPageMeta({
    title: "Invoices & Quotes · Free Nepal Invoice & Quotation Generator",
    description:
      "Create clean A4 invoices, quotations, and proforma invoices for Nepal with BS/AD dates, 13% VAT, Amount in Words, and optional payment QR. Local-first, zero watermarks.",
    path: "/finance/invoices",
    applicationCategory: "BusinessApplication",
  });
}

export default function InvoicesRoute() {
  return <InvoicesIndexView />;
}
