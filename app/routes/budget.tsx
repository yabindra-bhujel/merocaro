import { BudgetView } from "~/features/budget";

export function meta() {
  return [{ title: "Budget · Slate" }];
}

export default function BudgetRoute() {
  return <BudgetView />;
}
