import { InvoiceDetailView } from "~/features/billing/invoicing";
import { buildPageMeta } from "~/lib/seo";

export function meta() {
  return buildPageMeta({
    title: "Document · Invoices",
    description: "Edit and preview your local invoice document in merocaro.",
    path: "/invoices",
    noindex: true,
  });
}

export default function InvoiceDetailRoute() {
  return <InvoiceDetailView />;
}
