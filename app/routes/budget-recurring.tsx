import { RecurringView } from "~/features/finance/budget";

export function meta() {
  return [{ title: "Recurring · Budget · Slate" }];
}

export default function BudgetRecurringRoute() {
  return <RecurringView />;
}
