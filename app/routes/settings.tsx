import { SettingsView } from "~/features/settings";
import { buildPageMeta } from "~/lib/seo";

export function meta() {
  return buildPageMeta({
    title: "Settings",
    description:
      "Customize theme, BS/AD calendar system, number formatting, and sidebar visibility in Slate.",
    path: "/settings",
  });
}

export default function SettingsRoute() {
  return <SettingsView />;
}
