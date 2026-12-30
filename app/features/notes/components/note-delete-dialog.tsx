import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";

import type { Note } from "../types";
import { getNoteDisplayTitle } from "../utils/note-helpers";

interface NoteDeleteDialogProps {
  note: Note | null;
  isDeleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function NoteDeleteDialog({
  note,
  isDeleting,
  onCancel,
  onConfirm,
}: NoteDeleteDialogProps) {
  return (
    <Dialog
      open={note !== null}
      onOpenChange={(open) => {
        if (!open && !isDeleting) {
          onCancel();
        }
      }}
    >
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Delete note?</DialogTitle>
          <DialogDescription>
            {note
              ? `Remove "${getNoteDisplayTitle(note)}" permanently from local storage.`
              : "This note will be permanently removed."}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isDeleting}
            onClick={onCancel}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={isDeleting}
            onClick={onConfirm}
          >
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
