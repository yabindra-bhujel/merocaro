import { RentKhataView } from "~/features/billing/rent";
import { buildPageMeta } from "~/lib/seo";

export function meta() {
  return buildPageMeta({
    title: "Rent Khata",
    description:
      "Track monthly rent, utility bills, and unpaid balances locally in your browser with merocaro.",
    path: "/rent",
    applicationCategory: "FinanceApplication",
  });
}

export default function RentRoute() {
  return <RentKhataView />;
}
