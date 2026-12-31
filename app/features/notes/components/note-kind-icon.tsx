import { FileCode2, ListChecks, NotebookText } from "lucide-react";

import { cn } from "~/lib/utils";

import type { NoteKind } from "../types";
import { getNoteKind } from "../utils/note-helpers";

interface NoteKindIconProps {
  content: string;
  badge?: boolean;
  className?: string;
}

const KIND_ICON_MAP = {
  checklist: ListChecks,
  code: FileCode2,
  note: NotebookText,
} as const satisfies Record<NoteKind, typeof NotebookText>;

export function NoteKindIcon({
  content,
  badge = false,
  className,
}: NoteKindIconProps) {
  const kind = getNoteKind(content);
  const Icon = KIND_ICON_MAP[kind];

  if (badge) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          "flex size-7 shrink-0 items-center justify-center rounded-md border border-border/70 bg-muted/45 text-muted-foreground transition-colors group-hover:border-border group-hover:text-foreground",
          className,
        )}
      >
        <Icon className="size-3.5" />
      </span>
    );
  }

  return (
    <Icon
      aria-hidden="true"
      className={cn("size-3.5 shrink-0 text-muted-foreground", className)}
    />
  );
}
