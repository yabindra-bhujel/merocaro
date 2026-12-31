import { BudgetView } from "~/features/finance/budget";

export function meta() {
  return [{ title: "Budget · Slate" }];
}

export default function BudgetRoute() {
  return <BudgetView />;
}
