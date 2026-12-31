import { BudgetView } from "~/features/finance/budget";
import { buildPageMeta } from "~/lib/seo";

export function meta() {
  return buildPageMeta({
    title: "Budget Tracker · Monthly Expenses (NPR)",
    description:
      "Track monthly expenses and budgets locally in your browser with Nepal BS/AD calendar support and zero server sign-up.",
    path: "/budget",
    applicationCategory: "FinanceApplication",
  });
}

export default function BudgetRoute() {
  return <BudgetView />;
}
