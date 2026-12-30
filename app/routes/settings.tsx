import { SettingsView } from "~/features/settings";

export function meta() {
  return [{ title: "Settings · Slate" }];
}

export default function SettingsRoute() {
  return <SettingsView />;
}
