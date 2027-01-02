import { SalaryTaxView } from "~/features/finance/salary-tax";
import { buildPageMeta } from "~/lib/seo";

export function meta() {
  return buildPageMeta({
    title: "Nepal Salary & Income Tax Calculator · Monthly Take-Home",
    description:
      "Calculate Nepal monthly take-home salary, annual income tax across slabs, SSF/PF deductions, insurance credits, and female tax rebate.",
    path: "/finance/salary-tax",
    applicationCategory: "FinanceApplication",
  });
}

export default function FinanceSalaryTaxRoute() {
  return <SalaryTaxView />;
}
