import { HomeView } from "~/features/home";
import { buildPageMeta } from "~/lib/seo";

export function meta() {
  return buildPageMeta({
    title: "merocaro — Personal Finance, Invoices & Tools for Nepal",
    description:
      "Free, offline-ready workspace for Nepal with budget tracking, assets, rent khata, invoices, salary tax, 13% VAT and TDS, EMI calculators, BS/AD calendar, and Markdown notes.",
    path: "/",
    applicationCategory: "ProductivityApplication",
    includeWebSiteSchema: true,
  });
}

export default function HomeRoute() {
  return <HomeView />;
}
