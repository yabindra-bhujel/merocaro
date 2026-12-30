import { CalendarView } from "~/features/calendar";

export function meta() {
  return [{ title: "Calendar · Slate" }];
}

export default function CalendarRoute() {
  return <CalendarView />;
}
