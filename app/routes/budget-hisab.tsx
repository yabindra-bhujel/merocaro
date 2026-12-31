import { HisabView } from "~/features/finance";

export function meta() {
  return [{ title: "Hisab · Budget · Slate" }];
}

export default function BudgetHisabRoute() {
  return <HisabView />;
}
