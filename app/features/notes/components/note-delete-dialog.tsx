import { ConfirmDeleteDialog } from "~/shared/components/confirm-delete-dialog";

import type { Note } from "../types";
import { getNoteDisplayTitle } from "../utils/note-helpers";

interface NoteDeleteDialogProps {
  note: Note | null;
  isDeleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function NoteDeleteDialog({ note, isDeleting, onCancel, onConfirm }: NoteDeleteDialogProps) {
  return (
    <ConfirmDeleteDialog
      open={note !== null}
      title="Delete note?"
      description={
        note
          ? `Remove "${getNoteDisplayTitle(note)}" permanently from local storage.`
          : "This note will be permanently removed."
      }
      isDeleting={isDeleting}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}
