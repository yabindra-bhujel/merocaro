import { ConfirmDeleteDialog } from "~/shared/components/confirm-delete-dialog";

export interface RentPendingDelete {
  kind: "tenancy" | "payment";
  id: string;
  label: string;
}

interface RentDeleteDialogProps {
  pending: RentPendingDelete | null;
  isDeleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

function getRentDeleteDescription(pending: RentPendingDelete | null): string {
  if (!pending) {
    return "This record will be removed.";
  }

  if (pending.kind === "tenancy") {
    return `Remove ${pending.label} and every payment recorded for them.`;
  }

  return `Remove the ${pending.label} payment from this khata.`;
}

export function RentDeleteDialog({
  pending,
  isDeleting,
  onCancel,
  onConfirm,
}: RentDeleteDialogProps) {
  const isTenancy = pending?.kind === "tenancy";

  return (
    <ConfirmDeleteDialog
      open={pending !== null}
      title={isTenancy ? "Delete this tenant?" : "Delete this payment?"}
      description={getRentDeleteDescription(pending)}
      isDeleting={isDeleting}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}
