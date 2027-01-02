import { VatTdsView } from "~/features/finance/vat-tds";
import { buildPageMeta } from "~/lib/seo";

export function meta() {
  return buildPageMeta({
    title: "Nepal 13% VAT & TDS Calculator · Net Payout",
    description:
      "Add or extract Nepal 13% VAT and calculate TDS withholding across IRD categories with instant net vendor payout summaries.",
    path: "/finance/vat-tds",
    applicationCategory: "FinanceApplication",
  });
}

export default function FinanceVatTdsRoute() {
  return <VatTdsView />;
}
