import { AboutView } from "~/features/about";
import { buildPageMeta } from "~/lib/seo";

export function meta() {
  return buildPageMeta({
    title: "About & Privacy",
    description:
      "Learn how merocaro works as a free, local-first Nepal utility workspace with no accounts and no server uploads.",
    path: "/about",
  });
}

export default function AboutRoute() {
  return <AboutView />;
}
