import { CalendarView } from "~/features/date-tools";
import { buildPageMeta } from "~/lib/seo";

export function meta() {
  return buildPageMeta({
    title: "merocaro — Local-First Workspace for Nepal",
    path: "/",
    applicationCategory: "ProductivityApplication",
  });
}

export default function HomeRoute() {
  return <CalendarView />;
}
