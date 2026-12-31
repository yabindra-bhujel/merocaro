import { DateToolsView } from "~/features/date-tools";
import { buildPageMeta } from "~/lib/seo";

export function meta() {
  return buildPageMeta({
    title: "BS to AD & AD to BS Date Converter · Nepal",
    description:
      "Convert dates accurately between Nepali Bikram Sambat (BS) and Gregorian (AD) calendars directly in your browser.",
    path: "/date-tools/converter",
    applicationCategory: "UtilitiesApplication",
  });
}

export default function DateToolsConverterRoute() {
  return <DateToolsView tab="converter" />;
}
