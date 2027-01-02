import { useState, type SubmitEvent } from "react";

import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import type { BudgetRepository } from "~/features/finance/budget/data/budget-repository";
import { createSqliteBudgetRepository } from "~/features/finance/budget/data/sqlite-budget-repository";
import { DEFAULT_BUDGET_CATEGORIES } from "~/features/finance/budget/utils/budget-format";
import { formatAmountInput, parseAmountInput, readSavedNumberFormat } from "~/lib/currency";
import { getLocalTodayIso } from "~/lib/nepali-date";

interface QuickExpenseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved?: () => void;
  budgetRepository?: BudgetRepository;
}

let cachedBudgetRepo: BudgetRepository | null = null;

function getDefaultBudgetRepository(): BudgetRepository {
  if (!cachedBudgetRepo) {
    cachedBudgetRepo = createSqliteBudgetRepository();
  }
  return cachedBudgetRepo;
}

export function QuickExpenseDialog({
  open,
  onOpenChange,
  onSaved,
  budgetRepository,
}: QuickExpenseDialogProps) {
  const numberFormat = readSavedNumberFormat();
  const [title, setTitle] = useState("");
  const [amountRaw, setAmountRaw] = useState("");
  const [category, setCategory] = useState<string>(DEFAULT_BUDGET_CATEGORIES[0]);
  const [date, setDate] = useState(() => getLocalTodayIso());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setTitle("");
    setAmountRaw("");
    setCategory(DEFAULT_BUDGET_CATEGORIES[0]);
    setDate(getLocalTodayIso());
    setError(null);
  }

  function handleOpenChange(next: boolean) {
    if (!next) {
      reset();
    }
    onOpenChange(next);
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedTitle = title.trim();
    const amount = parseAmountInput(amountRaw);
    if (!trimmedTitle) {
      setError("Enter an expense title.");
      return;
    }
    if (amount === null || amount <= 0) {
      setError("Enter a valid amount.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const repo = budgetRepository ?? getDefaultBudgetRepository();
      await repo.createEntry({
        title: trimmedTitle,
        amount,
        category,
        date: date.trim() || getLocalTodayIso(),
        note: "",
      });
      onSaved?.();
      handleOpenChange(false);
    } catch {
      setError("Could not save expense.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Quick expense</DialogTitle>
          <DialogDescription>Add a single expense entry to your monthly budget.</DialogDescription>
        </DialogHeader>

        <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="quick-expense-title" className="text-xs">
              Title
            </Label>
            <Input
              id="quick-expense-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g., Lunch, groceries, taxi"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="quick-expense-amount" className="text-xs">
                Amount (NPR)
              </Label>
              <Input
                id="quick-expense-amount"
                inputMode="decimal"
                value={amountRaw}
                onChange={(event) =>
                  setAmountRaw(formatAmountInput(event.target.value, numberFormat))
                }
                placeholder="500"
                className="font-mono tabular-nums"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="quick-expense-category" className="text-xs">
                Category
              </Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger id="quick-expense-category" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper" align="start">
                  {DEFAULT_BUDGET_CATEGORIES.map((item) => (
                    <SelectItem key={item} value={item}>
                      {item}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="quick-expense-date" className="text-xs">
              Date (AD)
            </Label>
            <Input
              id="quick-expense-date"
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className="font-mono tabular-nums"
            />
          </div>

          {error ? <p className="text-xs text-destructive">{error}</p> : null}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : "Add expense"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
