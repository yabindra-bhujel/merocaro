import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";

import type { BudgetEntry, BudgetNumberFormat } from "../types";
import { formatCurrency } from "../utils/budget-format";

interface BudgetDeleteDialogProps {
  entry: BudgetEntry | null;
  numberFormat: BudgetNumberFormat;
  isDeleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function BudgetDeleteDialog({
  entry,
  numberFormat,
  isDeleting,
  onCancel,
  onConfirm,
}: BudgetDeleteDialogProps) {
  return (
    <Dialog
      open={entry !== null}
      onOpenChange={(open) => {
        if (!open && !isDeleting) {
          onCancel();
        }
      }}
    >
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Delete entry?</DialogTitle>
          <DialogDescription>
            {entry
              ? `Remove "${entry.title}" (${formatCurrency(entry.amount, numberFormat)}) from this month.`
              : "This entry will be removed."}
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
