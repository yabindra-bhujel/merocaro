import { useCallback, useState } from "react";

import { WorkspaceFrame } from "~/shared/components/workspace-frame";

import { useNotes } from "../hooks/use-notes";
import type { Note } from "../types";
import { buildNoteMarkdown, slugifyNoteFilename } from "../utils/note-helpers";
import { NoteDeleteDialog } from "./note-delete-dialog";
import { NoteEditor } from "./note-editor";
import { NotesSidebar } from "./notes-sidebar";

export function NotesView() {
  const {
    notes,
    filteredNotes,
    activeNote,
    activeNoteId,
    mode,
    setMode,
    query,
    setQuery,
    calendarSystem,
    saveState,
    error,
    selectNote,
    createNote,
    updateNoteDraft,
    togglePin,
    removeNote,
  } = useNotes();

  const [pendingDelete, setPendingDelete] = useState<Note | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleSelectNote = useCallback(
    (id: string) => {
      void selectNote(id);
    },
    [selectNote],
  );

  const handleCreateNote = useCallback(() => {
    void createNote();
  }, [createNote]);

  const handleTogglePin = useCallback(
    (id: string) => {
      void togglePin(id);
    },
    [togglePin],
  );

  const handleExport = useCallback((note: Note) => {
    const markdown = buildNoteMarkdown(note);
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = slugifyNoteFilename(note);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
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
      }
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <WorkspaceFrame className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
      {error ? (
        <div
          role="alert"
          className="border-b border-border bg-destructive/10 px-4 py-2 text-xs text-destructive"
        >
          {error}
        </div>
      ) : null}

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <NotesSidebar
          notes={filteredNotes}
          totalCount={notes.length}
          activeNoteId={activeNoteId}
          query={query}
          calendarSystem={calendarSystem}
          onQueryChange={setQuery}
          onSelectNote={handleSelectNote}
          onCreateNote={handleCreateNote}
        />

        <NoteEditor
          note={activeNote}
          mode={mode}
          saveState={saveState}
          calendarSystem={calendarSystem}
          onModeChange={setMode}
          onChangeDraft={updateNoteDraft}
          onTogglePin={handleTogglePin}
          onExport={handleExport}
          onRequestDelete={setPendingDelete}
          onCreateNote={handleCreateNote}
        />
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
