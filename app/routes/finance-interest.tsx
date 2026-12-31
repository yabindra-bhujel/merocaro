import { InterestView } from "~/features/finance/loan-interest";
import { buildPageMeta } from "~/lib/seo";

export function meta() {
  return buildPageMeta({
    title: "Interest (Byaj) Calculator Nepal · Simple & Compound",
    description:
      "Free Nepal interest (Byaj) calculator supporting simple and compound interest, annual % or monthly Rs./100/mo rates, and BS/AD date ranges.",
    path: "/finance/emi/interest",
    applicationCategory: "FinanceApplication",
    faq: [
      {
        question: "Does this support Nepali monthly interest rates (Rs. per 100 per month)?",
        answer:
          "Yes. Switch the rate unit between annual percentage (% / yr) and traditional Nepali monthly rate (Rs./100/mo).",
      },
      {
        question: "Can I calculate interest between two BS or AD dates?",
        answer:
          "Yes. Select Dates mode to calculate exact duration and interest between a start and end date.",
      },
    ],
  });
}

export default function FinanceInterestRoute() {
  return <InterestView />;
}
