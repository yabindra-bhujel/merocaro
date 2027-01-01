import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { ArrowLeft, NotebookPen, Plus } from "lucide-react";

import { Button } from "~/components/ui/button";
import { useIsMobile } from "~/hooks/use-mobile";
import { WorkspaceFrame } from "~/shared/components/workspace-frame";

import { useNotes } from "../hooks/use-notes";
import type { Note, NoteEditorMode, NoteUpdateInput } from "../types";
import { exportNoteAsMarkdown, getNoteDisplayTitle } from "../utils/note-helpers";
import { NoteDeleteDialog } from "./note-delete-dialog";
import { NoteEditor } from "./note-editor";

function parseModeParam(value: string | null): NoteEditorMode | null {
  if (value === "write" || value === "split" || value === "preview") {
    return value;
  }
  return null;
}

export function NoteDetailView() {
  const isMobile = useIsMobile();
  const { noteId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const {
    notes,
    calendarSystem,
    saveState,
    isLoading,
    error,
    createNote,
    updateNoteDraft,
    togglePin,
    toggleChecklist,
    removeNote,
  } = useNotes();

  const note = notes.find((item) => item.id === noteId) ?? null;

  useEffect(() => {
    if (!note) {
      return;
    }
    const previousTitle = document.title;
    document.title = `${getNoteDisplayTitle(note)} · Notes · merocaro`;
    return () => {
      document.title = previousTitle;
    };
  }, [note]);

  const [manualMode, setManualMode] = useState<{
    noteId: string | undefined;
    mode: NoteEditorMode;
  } | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Note | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const requestedMode = parseModeParam(searchParams.get("mode"));
  const resolvedMode: NoteEditorMode =
    (manualMode && manualMode.noteId === noteId ? manualMode.mode : null) ??
    requestedMode ??
    (note && !note.content.trim() ? "write" : "preview");
  const mode: NoteEditorMode =
    isMobile && resolvedMode === "split"
      ? note && !note.content.trim()
        ? "write"
        : "preview"
      : resolvedMode;

  const handleModeChange = useCallback(
    (nextMode: NoteEditorMode) => {
      setManualMode({ noteId, mode: nextMode });
      if (searchParams.has("mode")) {
        const next = new URLSearchParams(searchParams);
        next.delete("mode");
        setSearchParams(next, { replace: true });
      }
    },
    [noteId, searchParams, setSearchParams],
  );

  const handleChangeDraft = useCallback(
    (id: string, patch: Partial<NoteUpdateInput>) => {
      setManualMode((prev) => (prev && prev.noteId === id ? prev : { noteId: id, mode }));
      updateNoteDraft(id, patch);
    },
    [mode, updateNoteDraft],
  );

  const handleSelectNote = useCallback(
    (id: string) => {
      if (id !== noteId) {
        navigate(`/notes/${id}`);
      }
    },
    [navigate, noteId],
  );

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

  const handleExport = useCallback((target: Note) => {
    exportNoteAsMarkdown(target);
  }, []);

  async function confirmDelete() {
    if (!pendingDelete) {
      return;
    }

    setIsDeleting(true);
    try {
      const ok = await removeNote(pendingDelete.id);
      if (ok) {
        setPendingDelete(null);
        navigate("/notes", { replace: true });
      }
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <WorkspaceFrame className="flex h-full min-h-0 flex-col overflow-hidden bg-background max-md:h-auto max-md:overflow-visible">
      {error ? (
        <div
          role="alert"
          className="border-b border-border bg-destructive/10 px-4 py-2 text-xs text-destructive"
        >
          {error}
        </div>
      ) : null}

      {isLoading ? (
        <div className="flex flex-1 items-center justify-center text-xs text-muted-foreground">
          Loading note…
        </div>
      ) : !note ? (
        <div className="flex flex-1 flex-col">
          <header className="flex h-12 shrink-0 items-center border-b border-border px-4">
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-foreground"
            >
              <Link to="/notes">
                <ArrowLeft className="size-3.5" aria-hidden="true" />
                <span>Notes</span>
              </Link>
            </Button>
          </header>

          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
            <div className="flex size-10 items-center justify-center rounded-lg border border-border bg-muted/40 text-muted-foreground">
              <NotebookPen className="size-4" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-sm font-medium text-foreground">Note not found</p>
              <p className="text-xs text-muted-foreground">It may have been deleted or moved.</p>
            </div>
            <div className="flex items-center gap-2">
              <Button asChild variant="outline" size="sm">
                <Link to="/notes">Back to Notes</Link>
              </Button>
              <Button type="button" size="sm" onClick={() => void handleCreateNote()}>
                <Plus aria-hidden="true" />
                <span>New note</span>
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <NoteEditor
          note={note}
          allNotes={notes}
          mode={mode}
          saveState={saveState}
          calendarSystem={calendarSystem}
          autoFocusTitle={requestedMode === "write" && !note.title.trim()}
          onModeChange={handleModeChange}
          onChangeDraft={handleChangeDraft}
          onToggleChecklist={toggleChecklist}
          onTogglePin={handleTogglePin}
          onExport={handleExport}
          onRequestDelete={setPendingDelete}
          onSelectNote={handleSelectNote}
          onCreateNote={() => void handleCreateNote()}
        />
      )}

      <NoteDeleteDialog
        note={pendingDelete}
        isDeleting={isDeleting}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => void confirmDelete()}
      />
    </WorkspaceFrame>
  );
}
