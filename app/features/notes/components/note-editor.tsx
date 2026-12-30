import { useDeferredValue } from "react";
import { Download, FileText, Pin, Plus, Trash2 } from "lucide-react";

import { Button } from "~/components/ui/button";
import type { CalendarSystemPreference } from "~/lib/nepali-date";
import { cn } from "~/lib/utils";

import type { NoteSaveState } from "../hooks/use-notes";
import type { Note, NoteEditorMode, NoteUpdateInput } from "../types";
import { formatNoteDate } from "../utils/note-helpers";
import { NoteMarkdownPreview } from "./note-markdown-preview";

interface NoteEditorProps {
  note: Note | null;
  mode: NoteEditorMode;
  saveState: NoteSaveState;
  calendarSystem: CalendarSystemPreference;
  onModeChange: (mode: NoteEditorMode) => void;
  onChangeDraft: (id: string, patch: Partial<NoteUpdateInput>) => void;
  onTogglePin: (id: string) => void;
  onExport: (note: Note) => void;
  onRequestDelete: (note: Note) => void;
  onCreateNote: () => void;
}

const EDITOR_MODES: readonly { value: NoteEditorMode; label: string }[] = [
  { value: "write", label: "Write" },
  { value: "split", label: "Split" },
  { value: "preview", label: "Preview" },
];

export function NoteEditor({
  note,
  mode,
  saveState,
  calendarSystem,
  onModeChange,
  onChangeDraft,
  onTogglePin,
  onExport,
  onRequestDelete,
  onCreateNote,
}: NoteEditorProps) {
  const deferredContent = useDeferredValue(note?.content ?? "");

  if (!note) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 bg-background px-6 text-center">
        <div className="flex size-10 items-center justify-center rounded-lg border border-border bg-muted/40 text-muted-foreground">
          <FileText className="size-4" aria-hidden="true" />
        </div>
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium text-foreground">No note selected</p>
          <p className="text-xs text-muted-foreground">
            Create a note to capture ideas, meeting minutes, or checklists.
          </p>
        </div>
        <Button type="button" size="sm" onClick={onCreateNote}>
          <Plus aria-hidden="true" />
          <span>New note</span>
        </Button>
      </div>
    );
  }

  const showEditor = mode === "write" || mode === "split";
  const showPreview = mode === "preview" || mode === "split";

  return (
    <div className="flex min-w-0 flex-1 flex-col bg-background">
      <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-border px-4">
        <div className="flex items-center gap-3">
          <div
            role="group"
            aria-label="Editor mode"
            className="flex items-center rounded-md border border-border bg-muted/50 p-0.5"
          >
            {EDITOR_MODES.map((item) => (
              <button
                key={item.value}
                type="button"
                aria-pressed={mode === item.value}
                onClick={() => onModeChange(item.value)}
                className={cn(
                  "rounded-sm px-2.5 py-1 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                  mode === item.value
                    ? "bg-background font-medium text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>

          <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
            Created {formatNoteDate(note.createdAt, calendarSystem)}
          </span>

          {saveState !== "idle" ? (
            <span className="text-[11px] text-muted-foreground">
              {saveState === "saving" ? "Saving…" : "Saved"}
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={note.pinned ? "Unpin note" : "Pin note"}
            aria-pressed={note.pinned}
            title={note.pinned ? "Unpin note" : "Pin note"}
            onClick={() => onTogglePin(note.id)}
            className={cn(note.pinned && "bg-muted text-foreground")}
          >
            <Pin
              className={cn("size-3.5", note.pinned && "fill-current")}
              aria-hidden="true"
            />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label="Export markdown"
            onClick={() => onExport(note)}
          >
            <Download className="size-3.5" aria-hidden="true" />
            <span>.md</span>
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Delete note"
            title="Delete note"
            onClick={() => onRequestDelete(note)}
            className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
          </Button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col">
        <div
          className={cn(
            "shrink-0 border-b border-border/70 px-6 py-3",
            mode !== "split" && "mx-auto w-full max-w-3xl border-b-0 px-8 pt-6 pb-2",
          )}
        >
          <input
            type="text"
            value={note.title}
            aria-label="Note title"
            placeholder="Untitled"
            onChange={(e) =>
              onChangeDraft(note.id, { title: e.target.value })
            }
            className="w-full bg-transparent text-2xl font-semibold tracking-tight text-foreground placeholder:text-muted-foreground/50 focus:outline-none"
          />
        </div>

        <div
          className={cn(
            "min-h-0 flex-1",
            mode === "split" ? "grid grid-cols-2" : "flex flex-col",
          )}
        >
          {showEditor ? (
            <div
              className={cn(
                "scroll-region flex min-h-0 flex-1 flex-col",
                mode === "split"
                  ? "border-r border-border px-6 py-4"
                  : "mx-auto w-full max-w-3xl px-8 py-3",
              )}
            >
              <textarea
                value={note.content}
                aria-label="Note content"
                placeholder="Write in Markdown…"
                onChange={(e) =>
                  onChangeDraft(note.id, { content: e.target.value })
                }
                className="min-h-80 w-full flex-1 resize-none bg-transparent font-mono text-[13px] leading-relaxed text-foreground placeholder:font-sans placeholder:text-muted-foreground/50 focus:outline-none"
              />
            </div>
          ) : null}

          {showPreview ? (
            <div
              aria-label="Markdown preview"
              className={cn(
                "scroll-region min-h-0 flex-1",
                mode === "split"
                  ? "bg-muted/10 px-6 py-4"
                  : "mx-auto w-full max-w-3xl px-8 py-3 pb-12",
              )}
            >
              <NoteMarkdownPreview content={deferredContent} />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
