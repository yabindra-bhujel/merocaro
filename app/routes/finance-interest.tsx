import { InterestView } from "~/features/finance/loan-interest";
import { buildPageMeta } from "~/lib/seo";

export function meta() {
  return buildPageMeta({
    title: "Interest & Byaj Calculator Nepal · Simple & Compound",
    description:
      "Free Nepal interest and byaj calculator supporting simple and compound interest, annual % or monthly Rs./100/mo rates, and BS/AD date ranges.",
    path: "/finance/emi/interest",
    applicationCategory: "FinanceApplication",
  });
}

export default function FinanceInterestRoute() {
  return <InterestView />;
}
