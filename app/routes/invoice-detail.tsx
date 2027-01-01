import { InvoiceDetailView } from "~/features/billing/invoicing";

export function meta() {
  return [{ title: "Document · Invoices & Quotes · merocaro" }];
}

export default function InvoiceDetailRoute() {
  return <InvoiceDetailView />;
}
