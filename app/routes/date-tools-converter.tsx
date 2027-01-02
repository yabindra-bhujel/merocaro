import { DateToolsView } from "~/features/date-tools";
import { buildPageMeta } from "~/lib/seo";

export function meta() {
  return buildPageMeta({
    title: "BS to AD & AD to BS Date Converter · Free Nepali Tool",
    description:
      "Convert Nepali BS to AD and AD to BS dates accurately in your browser. Instant, free, and offline-ready.",
    path: "/date-tools/converter",
    applicationCategory: "UtilitiesApplication",
  });
}

export default function DateToolsConverterRoute() {
  return <DateToolsView tab="converter" />;
}
