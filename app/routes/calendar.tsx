import { CalendarView } from "~/features/date-tools";
import { buildPageMeta } from "~/lib/seo";

export function meta() {
  return buildPageMeta({
    title: "Nepali Calendar (BS / AD) · Holidays & Live Clock",
    description:
      "Free Nepali Bikram Sambat (BS) and Gregorian (AD) calendar with month and year views, Nepal public holidays, and live NPT clock.",
    path: "/calendar",
    applicationCategory: "UtilitiesApplication",
  });
}

export default function CalendarRoute() {
  return <CalendarView />;
}
