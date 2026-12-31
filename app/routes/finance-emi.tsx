import { EmiView } from "~/features/finance/loan-interest";
import { buildPageMeta } from "~/lib/seo";

export function meta() {
  return buildPageMeta({
    title: "EMI Calculator Nepal · Loan Repayment & Amortization",
    description:
      "Free loan EMI calculator for Nepal (NPR). Compute monthly installment, total interest payable, and yearly or monthly amortization schedule instantly.",
    path: "/finance/emi",
    applicationCategory: "FinanceApplication",
    faq: [
      {
        question: "How is loan EMI calculated?",
        answer:
          "EMI is calculated with P × r × (1 + r)^n / ((1 + r)^n − 1), where P is principal, r is monthly interest rate, and n is tenure in months.",
      },
      {
        question: "Can I view both yearly and monthly repayment schedules?",
        answer:
          "Yes. Toggle between Yearly and Monthly views to inspect principal paid, interest paid, total payment, and remaining balance per period.",
      },
    ],
  });
}

export default function FinanceEmiRoute() {
  return <EmiView />;
}
