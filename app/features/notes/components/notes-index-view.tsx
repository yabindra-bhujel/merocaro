import { memo, useCallback, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import {
  Clock,
  FileUp,
  Layers,
  ListTodo,
  NotebookPen,
  Pin,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";

import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import type { CalendarSystemPreference } from "~/lib/nepali-date";
import { cn } from "~/lib/utils";
import { SegmentedControl, type SegmentedOption } from "~/shared/components/segmented-control";
import { WorkspaceFrame } from "~/shared/components/workspace-frame";

import { useNotes } from "../hooks/use-notes";
import type { Note, NoteFilter } from "../types";
import {
  collectNoteTags,
  formatNoteDate,
  getChecklistStats,
  getNoteDisplayTitle,
  getNotePreview,
} from "../utils/note-helpers";
import { NoteChecklistProgress } from "./note-checklist-progress";
import { NoteDeleteDialog } from "./note-delete-dialog";
import { NoteSearchHighlight } from "./note-search-highlight";

const FILTER_OPTIONS: readonly SegmentedOption<NoteFilter>[] = [
  { value: "all", label: "All", icon: Layers },
  { value: "pinned", label: "Pinned", icon: Pin },
  { value: "checklists", label: "Checklists", icon: ListTodo },
];

interface NoteItemProps {
  note: Note;
  calendarSystem: CalendarSystemPreference;
  searchQuery: string;
  onTogglePin: (id: string) => void;
  onRequestDelete: (note: Note) => void;
}

const NoteCard = memo(function NoteCard({
  note,
  calendarSystem,
  searchQuery,
  onTogglePin,
  onRequestDelete,
}: NoteItemProps) {
  const isUntitled = !note.title.trim();
  const checklistStats = getChecklistStats(note.content);

  return (
    <article className="group relative flex flex-col justify-between rounded-xl border border-border bg-card transition-colors hover:border-foreground/20 hover:bg-muted/25">
      <Link
        to={`/notes/${note.id}`}
        className="flex min-h-24 flex-1 flex-col justify-between gap-2.5 rounded-xl p-3.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <div className="flex flex-col gap-1 pr-14 md:pr-7">
          <h3
            className={cn(
              "truncate text-sm font-semibold tracking-tight",
              isUntitled ? "text-muted-foreground" : "text-foreground",
            )}
          >
            <NoteSearchHighlight text={getNoteDisplayTitle(note)} query={searchQuery} />
          </h3>
          <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
            <NoteSearchHighlight text={getNotePreview(note.content)} query={searchQuery} />
          </p>
        </div>

        <div className="flex min-h-5 items-center justify-between gap-2">
          <span className="font-mono text-[11px] text-muted-foreground/85 tabular-nums">
            {formatNoteDate(note.updatedAt, calendarSystem)}
          </span>
          <NoteChecklistProgress stats={checklistStats} variant="compact" />
        </div>
      </Link>

      <div className="absolute top-3 right-3 flex items-center gap-0.5 rounded-md bg-card/90">
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label={`Delete ${getNoteDisplayTitle(note)}`}
          title="Delete note"
          onClick={() => onRequestDelete(note)}
          className="inline-flex text-muted-foreground hover:bg-destructive/10 hover:text-destructive focus-visible:inline-flex md:hidden md:group-focus-within:inline-flex md:group-hover:inline-flex"
        >
          <Trash2 className="size-3" aria-hidden="true" />
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label={note.pinned ? "Unpin note" : "Pin note"}
          title={note.pinned ? "Unpin note" : "Pin note"}
          onClick={() => onTogglePin(note.id)}
          className={cn(
            note.pinned
              ? "text-foreground"
              : "inline-flex text-muted-foreground md:hidden md:group-focus-within:inline-flex md:group-hover:inline-flex",
          )}
        >
          <Pin className={cn("size-3", note.pinned && "fill-current")} aria-hidden="true" />
        </Button>
      </div>
    </article>
  );
});

const NoteRow = memo(function NoteRow({
  note,
  calendarSystem,
  searchQuery,
  onTogglePin,
  onRequestDelete,
}: NoteItemProps) {
  const isUntitled = !note.title.trim();
  const checklistStats = getChecklistStats(note.content);

  return (
    <li className="group flex items-center gap-2 transition-colors hover:bg-muted/35">
      <Link
        to={`/notes/${note.id}`}
        className="flex min-w-0 flex-1 items-center gap-4 px-4 py-3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "truncate text-sm font-medium",
                isUntitled ? "text-muted-foreground" : "text-foreground",
              )}
            >
              <NoteSearchHighlight text={getNoteDisplayTitle(note)} query={searchQuery} />
            </span>
            {note.pinned ? (
              <Pin
                className="size-3 shrink-0 fill-current text-muted-foreground"
                aria-label="Pinned"
              />
            ) : null}
          </div>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            <NoteSearchHighlight text={getNotePreview(note.content)} query={searchQuery} />
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <NoteChecklistProgress stats={checklistStats} variant="compact" />
          <span className="hidden w-20 text-right font-mono text-[11px] text-muted-foreground/85 tabular-nums sm:inline">
            {formatNoteDate(note.updatedAt, calendarSystem)}
          </span>
        </div>
      </Link>

      <div className="hidden shrink-0 items-center gap-0.5 pr-3 group-focus-within:flex group-hover:flex">
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label={note.pinned ? "Unpin note" : "Pin note"}
          title={note.pinned ? "Unpin note" : "Pin note"}
          onClick={() => onTogglePin(note.id)}
          className="text-muted-foreground hover:text-foreground"
        >
          <Pin
            className={cn("size-3", note.pinned && "fill-current text-foreground")}
            aria-hidden="true"
          />
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label={`Delete ${getNoteDisplayTitle(note)}`}
          title="Delete note"
          onClick={() => onRequestDelete(note)}
          className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 className="size-3" aria-hidden="true" />
        </Button>
      </div>
    </li>
  );
});

export function NotesIndexView() {
  const navigate = useNavigate();
  const {
    notes,
    filteredNotes,
    query,
    setQuery,
    filter,
    setFilter,
    tagFilter,
    setTagFilter,
    calendarSystem,
    isLoading,
    error,
    createNote,
    importMarkdownFiles,
    togglePin,
    removeNote,
  } = useNotes();

  const importInputRef = useRef<HTMLInputElement>(null);
  const [pendingDelete, setPendingDelete] = useState<Note | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [importMessage, setImportMessage] = useState<string | null>(null);

  const availableTags = useMemo(() => collectNoteTags(notes), [notes]);

  const handleCreateNote = useCallback(async () => {
    const created = await createNote();
    if (created) {
      navigate(`/notes/${created.id}?mode=write`);
    }
  }, [createNote, navigate]);

  const handleTogglePin = useCallback(
    (id: string) => {
      void togglePin(id);
    },
    [togglePin],
  );

  async function confirmDelete() {
    if (!pendingDelete) {
      return;
    }

    setIsDeleting(true);
    try {
      const ok = await removeNote(pendingDelete.id);
      if (ok) {
        setPendingDelete(null);
      }
    } finally {
      setIsDeleting(false);
    }
  }

  const showGroupedSections = filter === "all" && !query.trim();
  const pinnedNotes = useMemo(
    () => (showGroupedSections ? filteredNotes.filter((n) => n.pinned) : []),
    [filteredNotes, showGroupedSections],
  );
  const otherNotes = useMemo(
    () => (showGroupedSections ? filteredNotes.filter((n) => !n.pinned) : filteredNotes),
    [filteredNotes, showGroupedSections],
  );

  const hasActiveFilter = Boolean(query.trim()) || filter !== "all" || Boolean(tagFilter);

  async function handleImportFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) {
      return;
    }
    const count = await importMarkdownFiles(fileList);
    if (count > 0) {
      setImportMessage(`Imported ${count} ${count === 1 ? "note" : "notes"}.`);
    }
  }

  return (
    <WorkspaceFrame className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
      <header className="flex min-h-12 shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border bg-background px-4 py-2 sm:py-0">
        <div className="flex min-w-0 flex-wrap items-center gap-3 sm:h-12 sm:flex-nowrap sm:gap-4">
          <div className="flex items-baseline gap-2">
            <h1 className="text-base font-semibold tracking-tight text-foreground">Notes</h1>
            {notes.length > 0 ? (
              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                {notes.length}
              </span>
            ) : null}
          </div>

          <SegmentedControl
            label="Filter notes"
            options={FILTER_OPTIONS}
            value={filter}
            onChange={setFilter}
            size="sm"
          />
        </div>

        <div className="flex w-full items-center gap-2 sm:w-auto">
          <div className="relative flex min-w-0 flex-1 items-center sm:w-56 sm:flex-none">
            <Search
              className="pointer-events-none absolute left-2.5 size-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notes…"
              aria-label="Search notes"
              className="h-7 bg-background pr-7 pl-8 text-xs md:text-xs"
            />
            {query ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery("")}
                className="absolute right-1.5 rounded-sm p-0.5 text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
              >
                <X className="size-3" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => importInputRef.current?.click()}
          >
            <FileUp aria-hidden="true" />
            <span className="hidden sm:inline">Import .md</span>
          </Button>

          <Button type="button" size="sm" onClick={() => void handleCreateNote()}>
            <Plus aria-hidden="true" />
            <span>New note</span>
          </Button>

          <input
            ref={importInputRef}
            type="file"
            accept=".md,text/markdown"
            multiple
            className="sr-only"
            onChange={(event) => {
              void handleImportFiles(event.target.files);
              event.target.value = "";
            }}
          />
        </div>
      </header>

      {availableTags.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5 border-b border-border px-4 py-2">
          <span className="text-[11px] font-medium text-muted-foreground">Tags</span>
          <button
            type="button"
            onClick={() => setTagFilter(null)}
            className={cn(
              "rounded-full border px-2 py-0.5 text-[11px] transition-colors",
              tagFilter === null
                ? "border-foreground/20 bg-foreground text-background"
                : "border-border bg-background text-muted-foreground hover:text-foreground",
            )}
          >
            All
          </button>
          {availableTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setTagFilter(tagFilter === tag ? null : tag)}
              className={cn(
                "rounded-full border px-2 py-0.5 text-[11px] transition-colors",
                tagFilter === tag
                  ? "border-foreground/20 bg-foreground text-background"
                  : "border-border bg-background text-muted-foreground hover:text-foreground",
              )}
            >
              #{tag}
            </button>
          ))}
        </div>
      ) : null}

      {importMessage ? (
        <div
          role="status"
          className="border-b border-border bg-muted/30 px-4 py-2 text-xs text-muted-foreground"
        >
          {importMessage}
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="border-b border-border bg-destructive/10 px-4 py-2 text-xs text-destructive"
        >
          {error}
        </div>
      ) : null}

      <div className="scroll-region flex-1">
        <div className="flex w-full flex-col gap-5 px-4 py-5">
          {isLoading ? (
            <div className="py-12 text-center text-xs text-muted-foreground">Loading notes…</div>
          ) : notes.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
              <div className="flex size-10 items-center justify-center rounded-lg border border-border bg-muted/40 text-muted-foreground">
                <NotebookPen className="size-4" aria-hidden="true" />
              </div>
              <div className="flex flex-col gap-1">
                <p className="text-sm font-medium text-foreground">No notes yet</p>
                <p className="text-xs text-muted-foreground">
                  Capture ideas, meeting minutes, or interactive checklists in Markdown.
                </p>
              </div>
              <Button type="button" size="sm" onClick={() => void handleCreateNote()}>
                <Plus aria-hidden="true" />
                <span>New note</span>
              </Button>
            </div>
          ) : filteredNotes.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
              <p className="text-sm font-medium text-foreground">No matching notes</p>
              {hasActiveFilter ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setQuery("");
                    setFilter("all");
                    setTagFilter(null);
                  }}
                >
                  Clear filters
                </Button>
              ) : null}
            </div>
          ) : (
            <>
              {pinnedNotes.length > 0 ? (
                <section aria-labelledby="notes-pinned-heading" className="flex flex-col gap-2.5">
                  <h2
                    id="notes-pinned-heading"
                    className="flex items-center gap-1.5 px-0.5 text-[11px] font-medium tracking-wider text-muted-foreground uppercase"
                  >
                    <Pin className="size-3" aria-hidden="true" />
                    Pinned
                  </h2>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {pinnedNotes.map((note) => (
                      <NoteCard
                        key={note.id}
                        note={note}
                        calendarSystem={calendarSystem}
                        searchQuery={query}
                        onTogglePin={handleTogglePin}
                        onRequestDelete={setPendingDelete}
                      />
                    ))}
                  </div>
                </section>
              ) : null}

              {otherNotes.length > 0 ? (
                <section aria-labelledby="notes-list-heading" className="flex flex-col gap-2.5">
                  <h2
                    id="notes-list-heading"
                    className="flex items-center gap-1.5 px-0.5 text-[11px] font-medium tracking-wider text-muted-foreground uppercase"
                  >
                    {filter === "pinned" ? (
                      <Pin className="size-3" aria-hidden="true" />
                    ) : filter === "checklists" ? (
                      <ListTodo className="size-3" aria-hidden="true" />
                    ) : (
                      <Clock className="size-3" aria-hidden="true" />
                    )}
                    {showGroupedSections
                      ? pinnedNotes.length > 0
                        ? "Recent"
                        : "All notes"
                      : filter === "pinned"
                        ? "Pinned"
                        : filter === "checklists"
                          ? "Checklists"
                          : "Results"}
                  </h2>

                  {filter === "pinned" && !query.trim() ? (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {otherNotes.map((note) => (
                        <NoteCard
                          key={note.id}
                          note={note}
                          calendarSystem={calendarSystem}
                          searchQuery={query}
                          onTogglePin={handleTogglePin}
                          onRequestDelete={setPendingDelete}
                        />
                      ))}
                    </div>
                  ) : (
                    <ul className="divide-y divide-border/60 overflow-hidden rounded-xl border border-border bg-card">
                      {otherNotes.map((note) => (
                        <NoteRow
                          key={note.id}
                          note={note}
                          calendarSystem={calendarSystem}
                          searchQuery={query}
                          onTogglePin={handleTogglePin}
                          onRequestDelete={setPendingDelete}
                        />
                      ))}
                    </ul>
                  )}
                </section>
              ) : null}
            </>
          )}
        </div>
      </div>

      <NoteDeleteDialog
        note={pendingDelete}
        isDeleting={isDeleting}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => void confirmDelete()}
      />
    </WorkspaceFrame>
  );
}
