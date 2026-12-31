import { CalendarView } from "~/features/date-tools";

export function meta() {
  return [{ title: "Calendar · Slate" }];
}

export default function CalendarRoute() {
  return <CalendarView />;
}
