import { SalaryTaxView } from "~/features/finance";

export function meta() {
  return [{ title: "Salary & Tax · Finance · Slate" }];
}

export default function FinanceSalaryTaxRoute() {
  return <SalaryTaxView />;
}
