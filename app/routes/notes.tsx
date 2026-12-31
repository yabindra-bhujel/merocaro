import { NotesIndexView } from "~/features/notes";
import { buildPageMeta } from "~/lib/seo";

export function meta() {
  return buildPageMeta({
    title: "Markdown Notes & Checklists",
    description:
      "Local-first Markdown notes with GFM tables, interactive checklists, and instant offline SQLite storage in your browser.",
    path: "/notes",
    applicationCategory: "ProductivityApplication",
  });
}

export default function NotesRoute() {
  return <NotesIndexView />;
}
