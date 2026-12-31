import { NoteDetailView } from "~/features/notes";

export function meta() {
  return [{ title: "Note · Slate" }];
}

export default function NoteDetailRoute() {
  return <NoteDetailView />;
}
