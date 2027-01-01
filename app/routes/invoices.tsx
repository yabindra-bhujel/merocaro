import { InvoicesIndexView } from "~/features/billing/invoicing";
import { buildPageMeta } from "~/lib/seo";

export function meta() {
  return buildPageMeta({
    title: "Invoices · Free Nepal Invoice, Quotation & Proforma Generator",
    description:
      "Create clean A4 invoices, quotations, and proforma invoices for Nepal with BS/AD dates, 13% VAT, Amount in Words, and optional payment QR. Local-first, zero watermarks.",
    path: "/invoices",
    applicationCategory: "BusinessApplication",
  });
}

export default function InvoicesRoute() {
  return <InvoicesIndexView />;
}
