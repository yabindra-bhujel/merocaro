import { InterestView } from "~/features/finance/loan-interest";

export function meta() {
  return [{ title: "Interest · Loan & Interest · Slate" }];
}

export default function FinanceInterestRoute() {
  return <InterestView />;
}
