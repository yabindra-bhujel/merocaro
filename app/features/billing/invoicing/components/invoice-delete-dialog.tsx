import { ConfirmDeleteDialog } from "~/shared/components/confirm-delete-dialog";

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
    <ConfirmDeleteDialog
      open={Boolean(doc)}
      title="Delete document?"
      description={
        doc ? `This will permanently delete "${getDocDisplayTitle(doc)}" from this device.` : ""
      }
      isDeleting={isDeleting}
      onCancel={onCancel}
      onConfirm={onConfirm}
      showCloseButton={false}
    />
  );
}
