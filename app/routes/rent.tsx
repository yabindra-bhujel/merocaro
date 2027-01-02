import { RentKhataView } from "~/features/billing/rent";
import { buildPageMeta } from "~/lib/seo";

export function meta() {
  return buildPageMeta({
    title: "Rent Khata Nepal · Free Tenant & Utility Bill Tracker",
    description:
      "Track monthly room or flat rent, electricity and water bills, and unpaid tenant balances locally in your browser with Nepal BS/AD support.",
    path: "/rent",
    applicationCategory: "FinanceApplication",
  });
}

export default function RentRoute() {
  return <RentKhataView />;
}
