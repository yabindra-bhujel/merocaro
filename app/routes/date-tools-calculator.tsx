import { DateToolsView } from "~/features/date-tools";
import { buildPageMeta } from "~/lib/seo";

export function meta() {
  return buildPageMeta({
    title: "BS & AD Age and Date Duration Calculator",
    description:
      "Calculate exact age and duration between two dates across AD and Nepali BS calendars.",
    path: "/date-tools/calculator",
    applicationCategory: "UtilitiesApplication",
  });
}

export default function DateToolsCalculatorRoute() {
  return <DateToolsView tab="calculator" />;
}
