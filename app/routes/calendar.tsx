import { CalendarView } from "~/features/date-tools";
import { buildPageMeta } from "~/lib/seo";

export function meta() {
  return buildPageMeta({
    title: "Nepali Calendar BS/AD · Today's Nepali Date & Holidays",
    description:
      "Check today's Nepali date Bikram Sambat / BS  and AD date with Nepal public holidays, month and year patro views, and live NPT clock. Free and works offline.",
    path: "/calendar",
    applicationCategory: "UtilitiesApplication",
  });
}

export default function CalendarRoute() {
  return <CalendarView />;
}
