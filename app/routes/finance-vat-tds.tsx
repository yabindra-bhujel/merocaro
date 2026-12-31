import { VatTdsView } from "~/features/finance";

export function meta() {
  return [{ title: "VAT & TDS · Finance · Slate" }];
}

export default function FinanceVatTdsRoute() {
  return <VatTdsView />;
}
