import { splitSearchHighlight } from "../utils/note-helpers";

interface NoteSearchHighlightProps {
  text: string;
  query: string;
  className?: string;
}

export function NoteSearchHighlight({ text, query, className }: NoteSearchHighlightProps) {
  const parts = splitSearchHighlight(text, query);

  return (
    <span className={className}>
      {parts.map((part, index) =>
        part.match ? (
          <mark
            key={`${index}-${part.text}`}
            className="rounded-sm bg-amber-200/80 px-0.5 text-inherit dark:bg-amber-500/35"
          >
            {part.text}
          </mark>
        ) : (
          <span key={`${index}-${part.text}`}>{part.text}</span>
        ),
      )}
    </span>
  );
}
