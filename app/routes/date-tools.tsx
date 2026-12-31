import { redirect } from "react-router";

export function clientLoader() {
  return redirect("/date-tools/converter");
}

export default function DateToolsIndexRoute() {
  return null;
}
