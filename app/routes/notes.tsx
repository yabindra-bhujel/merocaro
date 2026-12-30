import { NotesView } from "~/features/notes";

export function meta() {
  return [{ title: "Notes · Slate" }];
}

export default function NotesRoute() {
  return <NotesView />;
}
