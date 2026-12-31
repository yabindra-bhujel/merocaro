import { FinancePlaceholderView } from "~/features/finance";

export function meta() {
  return [{ title: "Salary & Tax · Finance · Slate" }];
}

export default function FinanceSalaryTaxRoute() {
  return (
    <FinancePlaceholderView
      title="Salary & Tax"
      description="Gross-to-net salary breakdown, Nepal income tax slabs, SSF/EPF/CIT deductions, and rebates."
    />
  );
}
