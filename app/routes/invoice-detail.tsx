import { InvoiceDetailView } from "~/features/billing/invoicing";

export function meta() {
  return [{ title: "Document · Invoices · merocaro" }];
}

export default function InvoiceDetailRoute() {
  return <InvoiceDetailView />;
}
