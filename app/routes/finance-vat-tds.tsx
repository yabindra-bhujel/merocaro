import { FinancePlaceholderView } from "~/features/finance";

export function meta() {
  return [{ title: "VAT & TDS · Finance · Slate" }];
}

export default function FinanceVatTdsRoute() {
  return (
    <FinancePlaceholderView
      title="VAT & TDS"
      description="Add or extract 13% VAT and calculate withholding TDS amounts by Nepal payment category."
    />
  );
}
