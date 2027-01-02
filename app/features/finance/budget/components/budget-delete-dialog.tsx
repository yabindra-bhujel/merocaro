import { ConfirmDeleteDialog } from "~/shared/components/confirm-delete-dialog";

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
    <ConfirmDeleteDialog
      open={entry !== null}
      title="Delete entry?"
      description={
        entry
          ? `Remove "${entry.title}" (${formatCurrency(entry.amount, numberFormat)}) from this month.`
          : "This entry will be removed."
      }
      isDeleting={isDeleting}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}
