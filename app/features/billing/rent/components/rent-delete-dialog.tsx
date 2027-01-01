import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";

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

export function RentDeleteDialog({
  pending,
  isDeleting,
  onCancel,
  onConfirm,
}: RentDeleteDialogProps) {
  const isTenancy = pending?.kind === "tenancy";

  return (
    <Dialog
      open={pending !== null}
      onOpenChange={(open) => {
        if (!open && !isDeleting) {
          onCancel();
        }
      }}
    >
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{isTenancy ? "Delete this tenant?" : "Delete this payment?"}</DialogTitle>
          <DialogDescription>
            {pending
              ? isTenancy
                ? `Remove ${pending.label} and every payment recorded for them.`
                : `Remove the ${pending.label} payment from this khata.`
              : "This record will be removed."}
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
