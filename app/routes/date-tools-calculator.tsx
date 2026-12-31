import { DateToolsView } from "~/features/date-tools";

export function meta() {
  return [{ title: "Age & Duration · Slate" }];
}

export default function DateToolsCalculatorRoute() {
  return <DateToolsView tab="calculator" />;
}
