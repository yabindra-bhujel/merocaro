import { memo } from "react";
import { Pin, Plus, Search, X } from "lucide-react";

import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import type { CalendarSystemPreference } from "~/lib/nepali-date";
import { cn } from "~/lib/utils";

import { useSidebarWidth } from "../hooks/use-sidebar-width";
import type { Note } from "../types";
import {
  formatNoteDate,
  getNoteDisplayTitle,
  getNotePreview,
} from "../utils/note-helpers";

const SIDEBAR_WIDTH_OPTIONS = {
  storageKey: "slate.notes.sidebarWidth",
  defaultWidth: 288,
  minWidth: 200,
  maxWidth: 480,
};

interface NotesSidebarProps {
  notes: readonly Note[];
  totalCount: number;
  activeNoteId: string | null;
  query: string;
  calendarSystem: CalendarSystemPreference;
  onQueryChange: (query: string) => void;
  onSelectNote: (id: string) => void;
  onCreateNote: () => void;
}

interface NoteListItemProps {
  note: Note;
  isActive: boolean;
  calendarSystem: CalendarSystemPreference;
  onSelect: (id: string) => void;
}

const NoteListItem = memo(function NoteListItem({
  note,
  isActive,
  calendarSystem,
  onSelect,
}: NoteListItemProps) {
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(note.id)}
        aria-current={isActive ? "true" : undefined}
        className={cn(
          "flex w-full flex-col gap-1 border-b border-border/60 px-3.5 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
          isActive
            ? "bg-muted text-foreground"
            : "text-foreground hover:bg-muted/45",
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="min-w-0 flex-1 truncate text-xs font-semibold">
            {getNoteDisplayTitle(note)}
          </span>
          {note.pinned ? (
            <Pin
              className="size-3 shrink-0 fill-current text-muted-foreground"
              aria-label="Pinned"
            />
          ) : null}
        </div>

        <p className="truncate text-[11px] text-muted-foreground">
          {getNotePreview(note.content)}
        </p>

        <span className="font-mono text-[10px] text-muted-foreground/80 tabular-nums">
          {formatNoteDate(note.createdAt, calendarSystem)}
        </span>
      </button>
    </li>
  );
});

export function NotesSidebar({
  notes,
  totalCount,
  activeNoteId,
  query,
  calendarSystem,
  onQueryChange,
  onSelectNote,
  onCreateNote,
}: NotesSidebarProps) {
  const {
    width,
    minWidth,
    maxWidth,
    isResizing,
    handleResizeStart,
    handleKeyDown,
    handleResetWidth,
  } = useSidebarWidth(SIDEBAR_WIDTH_OPTIONS);

  return (
    <aside
      aria-label="Notes list"
      style={{ width }}
      className="relative flex h-full shrink-0 flex-col border-r border-border bg-muted/15"
    >
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-border px-3.5">
        <div className="flex items-baseline gap-2">
          <h1 className="text-base font-semibold tracking-tight text-foreground">
            Notes
          </h1>
          {totalCount > 0 ? (
            <span className="text-xs text-muted-foreground tabular-nums">
              {totalCount}
            </span>
          ) : null}
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="New note"
          title="New note"
          onClick={onCreateNote}
        >
          <Plus className="size-4" aria-hidden="true" />
        </Button>
      </div>

      <div className="shrink-0 border-b border-border p-2.5">
        <div className="relative flex items-center">
          <Search
            className="pointer-events-none absolute left-2 size-3.5 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search notes…"
            aria-label="Search notes"
            className="h-8 bg-background pr-7 pl-7 text-xs md:text-xs"
          />
          {query ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => onQueryChange("")}
              className="absolute right-1.5 rounded-sm p-0.5 text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
              <X className="size-3" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      <div className="scroll-region flex-1">
        {notes.length === 0 ? (
          <p className="px-4 py-8 text-center text-xs text-muted-foreground">
            {query.trim() ? "No matching notes" : "No notes yet"}
          </p>
        ) : (
          <ul>
            {notes.map((note) => (
              <NoteListItem
                key={note.id}
                note={note}
                isActive={note.id === activeNoteId}
                calendarSystem={calendarSystem}
                onSelect={onSelectNote}
              />
            ))}
          </ul>
        )}
      </div>

      <div
        role="separator"
        tabIndex={0}
        aria-orientation="vertical"
        aria-label="Resize notes sidebar"
        aria-valuemin={minWidth}
        aria-valuemax={maxWidth}
        aria-valuenow={width}
        title="Drag to resize (double-click to reset)"
        onMouseDown={handleResizeStart}
        onDoubleClick={handleResetWidth}
        onKeyDown={handleKeyDown}
        className={cn(
          "absolute top-0 -right-1 z-20 h-full w-2 cursor-col-resize transition-colors hover:bg-ring/35 focus-visible:bg-ring/50 focus-visible:outline-none",
          isResizing && "bg-ring/50",
        )}
      />
    </aside>
  );
}
