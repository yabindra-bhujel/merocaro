import { SettingsView } from "~/features/settings";
import { buildPageMeta } from "~/lib/seo";

export function meta() {
  return buildPageMeta({
    title: "Settings",
    description:
      "Customize theme, BS/AD calendar system, number formatting, and sidebar visibility in merocaro.",
    path: "/settings",
    noindex: true,
  });
}

export default function SettingsRoute() {
  return <SettingsView />;
}
