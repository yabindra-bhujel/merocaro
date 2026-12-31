import { DateToolsView } from "~/features/date-tools";

export function meta() {
  return [{ title: "Converter · Slate" }];
}

export default function DateToolsConverterRoute() {
  return <DateToolsView tab="converter" />;
}
