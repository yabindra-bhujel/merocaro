import { FinancePlaceholderView } from "~/features/finance";

export function meta() {
  return [{ title: "Loan / EMI · Finance · Slate" }];
}

export default function FinanceEmiRoute() {
  return (
    <FinancePlaceholderView
      title="Loan / EMI"
      description="Monthly installment, total interest, and amortization schedule for home, auto, and personal loans."
    />
  );
}
