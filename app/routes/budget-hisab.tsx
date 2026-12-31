import { HisabView } from "~/features/finance/budget";
import { buildPageMeta } from "~/lib/seo";

export function meta() {
  return buildPageMeta({
    title: "Hisab Ledger · Budget",
    description:
      "Track personal loans, shared expenses, and settlements locally in your browser with merocaro.",
    path: "/budget/hisab",
    applicationCategory: "FinanceApplication",
  });
}

export default function BudgetHisabRoute() {
  return <HisabView />;
}
