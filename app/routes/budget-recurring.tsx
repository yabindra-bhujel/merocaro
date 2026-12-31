import { RecurringView } from "~/features/finance/budget";
import { buildPageMeta } from "~/lib/seo";

export function meta() {
  return buildPageMeta({
    title: "Recurring Expenses · Budget",
    description:
      "Manage recurring monthly bills, rent, and subscriptions locally in merocaro with BS/AD date support.",
    path: "/budget/recurring",
    applicationCategory: "FinanceApplication",
  });
}

export default function BudgetRecurringRoute() {
  return <RecurringView />;
}
