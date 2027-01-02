import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";

interface ConfirmDeleteDialogProps {
  open: boolean;
  title: string;
  description: string;
  isDeleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  confirmLabel?: string;
  deletingLabel?: string;
  cancelLabel?: string;
  showCloseButton?: boolean;
}

/**
 * Shared confirmation dialog for destructive delete actions.
 */
export function ConfirmDeleteDialog({
  open,
  title,
  description,
  isDeleting,
  onCancel,
  onConfirm,
  confirmLabel = "Delete",
  deletingLabel = "Deleting…",
  cancelLabel = "Cancel",
  showCloseButton = true,
}: ConfirmDeleteDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isDeleting) {
          onCancel();
        }
      }}
    >
      <DialogContent showCloseButton={showCloseButton} className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isDeleting}
            onClick={onCancel}
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={isDeleting}
            onClick={onConfirm}
          >
            {isDeleting ? deletingLabel : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
