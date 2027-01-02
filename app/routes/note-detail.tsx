import { NoteDetailView } from "~/features/notes";
import { buildPageMeta } from "~/lib/seo";

export function meta() {
  return buildPageMeta({
    title: "Note",
    description:
      "Local-first Markdown note editor with interactive checklists and GFM preview in merocaro.",
    path: "/notes",
    noindex: true,
  });
}

export default function NoteDetailRoute() {
  return <NoteDetailView />;
}
