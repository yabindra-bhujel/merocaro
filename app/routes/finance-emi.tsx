import { EmiView } from "~/features/finance/loan-interest";
import { buildPageMeta } from "~/lib/seo";

export function meta() {
  return buildPageMeta({
    title: "EMI Calculator Nepal · Loan Repayment & Amortization",
    description:
      "Free loan EMI calculator for Nepal (NPR). Compute monthly installment, total interest payable, and yearly or monthly amortization schedule instantly.",
    path: "/finance/emi",
    applicationCategory: "FinanceApplication",
  });
}

export default function FinanceEmiRoute() {
  return <EmiView />;
}
