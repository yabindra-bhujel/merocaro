import { EmiView } from "~/features/finance/loan-interest";

export function meta() {
  return [{ title: "Loan / EMI · Finance · Slate" }];
}

export default function FinanceEmiRoute() {
  return <EmiView />;
}
