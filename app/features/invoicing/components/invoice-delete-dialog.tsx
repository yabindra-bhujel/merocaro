import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";

import type { BusinessDocument } from "../types";
import { getDocDisplayTitle } from "../utils/invoice-math";

interface InvoiceDeleteDialogProps {
  doc: BusinessDocument | null;
  isDeleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function InvoiceDeleteDialog({
  doc,
  isDeleting,
  onCancel,
  onConfirm,
}: InvoiceDeleteDialogProps) {
  return (
    <Dialog
      open={Boolean(doc)}
      onOpenChange={(open) => {
        if (!open && !isDeleting) {
          onCancel();
        }
      }}
    >
      <DialogContent showCloseButton={false} className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Delete document?</DialogTitle>
          <DialogDescription>
            {doc
              ? `This will permanently delete "${getDocDisplayTitle(doc)}" from this device.`
              : ""}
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
            {isDeleting ? "Deleting…" : "Delete"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
