import { VatTdsView } from "~/features/finance/vat-tds";
import { buildPageMeta } from "~/lib/seo";

export function meta() {
  return buildPageMeta({
    title: "Nepal VAT & TDS Calculator (13% VAT) · Net Payout",
    description:
      "Calculate Nepal 13% VAT (add or extract) and TDS withholding amounts for common IRD categories with instant net vendor payout summaries.",
    path: "/finance/vat-tds",
    applicationCategory: "FinanceApplication",
  });
}

export default function FinanceVatTdsRoute() {
  return <VatTdsView />;
}
