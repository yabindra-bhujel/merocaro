import { DateToolsView } from "~/features/date-tools";
import { buildPageMeta } from "~/lib/seo";

export function meta() {
  return buildPageMeta({
    title: "Age & Date Duration Calculator (BS / AD)",
    description:
      "Calculate exact age and date duration between two dates across Gregorian (AD) and Nepali Bikram Sambat (BS) calendars.",
    path: "/date-tools/calculator",
    applicationCategory: "UtilitiesApplication",
  });
}

export default function DateToolsCalculatorRoute() {
  return <DateToolsView tab="calculator" />;
}
