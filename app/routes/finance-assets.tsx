import { AssetsView } from "~/features/finance/assets";
import { buildPageMeta } from "~/lib/seo";

export function meta() {
  return buildPageMeta({
    title: "Assets · Net Worth Tracker",
    description:
      "Track cash, bank, gold, land, vehicles, and investments locally in your browser with merocaro.",
    path: "/finance/assets",
    applicationCategory: "FinanceApplication",
  });
}

export default function FinanceAssetsRoute() {
  return <AssetsView />;
}
