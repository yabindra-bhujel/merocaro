import { EmiView } from "~/features/finance";

export function meta() {
  return [{ title: "Loan / EMI · Finance · Slate" }];
}

export default function FinanceEmiRoute() {
  return <EmiView />;
}
