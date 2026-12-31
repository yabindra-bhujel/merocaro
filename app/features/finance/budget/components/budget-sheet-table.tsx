import { useRef, useState, type SubmitEvent } from "react";

import { Input } from "~/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { cn } from "~/lib/utils";

import type {
  BudgetCalendarSystem,
  BudgetEntry,
  BudgetEntryInput,
  BudgetNumberFormat,
  BudgetSummary,
} from "../types";
import {
  DEFAULT_BUDGET_CATEGORIES,
  formatAmountInput,
  formatCurrency,
  parseAmountInput,
} from "../utils/budget-format";
import { BudgetAddBar, BudgetAddField } from "./budget-add-bar";
import { BudgetDateCellInput } from "./budget-date-cell-input";
import { BudgetDeleteDialog } from "./budget-delete-dialog";
import { BudgetSheetRow } from "./budget-sheet-row";
import {
  BUDGET_TH_CLASS,
  BudgetTable,
  BudgetTableEmpty,
  BudgetTableFooter,
  BudgetTableHead,
} from "./budget-table";

interface BudgetSheetTableProps {
  entries: readonly BudgetEntry[];
  filteredSummary: BudgetSummary;
  defaultDate: string;
  calendarSystem: BudgetCalendarSystem;
  numberFormat: BudgetNumberFormat;
  hasActiveFilters: boolean;
  onAdd: (input: BudgetEntryInput) => Promise<boolean>;
  onUpdate: (id: string, input: BudgetEntryInput) => Promise<boolean>;
  onDelete: (id: string) => Promise<boolean>;
}

export function BudgetSheetTable({
  entries,
  filteredSummary,
  defaultDate,
  calendarSystem,
  numberFormat,
  hasActiveFilters,
  onAdd,
  onUpdate,
  onDelete,
}: BudgetSheetTableProps) {
  const addInputRef = useRef<HTMLInputElement | null>(null);
  const [newDate, setNewDate] = useState(defaultDate);
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState<string>("Food");
  const [newAmount, setNewAmount] = useState("");
  const [newNote, setNewNote] = useState("");
  const [amountError, setAmountError] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<BudgetEntry | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const effectiveDate = newDate || defaultDate;

  async function confirmDelete() {
    if (!pendingDelete) {
      return;
    }

    setIsDeleting(true);
    try {
      const ok = await onDelete(pendingDelete.id);
      if (ok) {
        setPendingDelete(null);
      }
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleAdd(event?: SubmitEvent<HTMLFormElement>) {
    event?.preventDefault();
    const trimmedTitle = newTitle.trim();
    if (!trimmedTitle) {
      addInputRef.current?.focus();
      return;
    }

    const parsedAmount = parseAmountInput(newAmount);
    if (parsedAmount === null) {
      setAmountError(true);
      return;
    }

    setAmountError(false);
    const ok = await onAdd({
      date: effectiveDate,
      title: trimmedTitle,
      category: newCategory,
      amount: parsedAmount,
      note: newNote.trim(),
    });

    if (ok) {
      setNewTitle("");
      setNewAmount("");
      setNewNote("");
      addInputRef.current?.focus();
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-background">
      <BudgetAddBar onSubmit={(event) => void handleAdd(event)}>
        <BudgetAddField
          label={`Date (${calendarSystem.toUpperCase()})`}
          htmlFor="new-expense-date"
          className="w-32"
        >
          <BudgetDateCellInput
            key={`${calendarSystem}-${effectiveDate}`}
            id="new-expense-date"
            variant="field"
            value={effectiveDate}
            calendarSystem={calendarSystem}
            ariaLabel="New entry date"
            onChange={setNewDate}
          />
        </BudgetAddField>

        <BudgetAddField
          label="Item"
          htmlFor="new-expense-item"
          className="min-w-44 flex-1"
        >
          <Input
            ref={addInputRef}
            id="new-expense-item"
            type="text"
            value={newTitle}
            aria-label="New entry item"
            placeholder="e.g., Lunch, Groceries"
            onChange={(e) => setNewTitle(e.target.value)}
            className="h-8 text-xs"
          />
        </BudgetAddField>

        <BudgetAddField
          label="Category"
          htmlFor="new-expense-category"
          className="w-32"
        >
          <Select value={newCategory} onValueChange={setNewCategory}>
            <SelectTrigger
              id="new-expense-category"
              aria-label="New entry category"
              size="sm"
              className="h-8 w-full text-xs"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" align="start">
              {DEFAULT_BUDGET_CATEGORIES.map((category) => (
                <SelectItem key={category} value={category} className="text-xs">
                  {category}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </BudgetAddField>

        <BudgetAddField
          label="Amount (NPR)"
          htmlFor="new-expense-amount"
          className="w-28"
        >
          <Input
            id="new-expense-amount"
            type="text"
            value={newAmount}
            aria-label="New entry amount"
            inputMode="decimal"
            placeholder="0"
            aria-invalid={amountError}
            onChange={(e) => {
              setNewAmount(formatAmountInput(e.target.value, numberFormat));
              if (amountError) setAmountError(false);
            }}
            className={cn(
              "h-8 text-right font-mono text-xs tabular-nums",
              amountError && "border-destructive ring-1 ring-destructive",
            )}
          />
        </BudgetAddField>

        <BudgetAddField
          label="Note"
          htmlFor="new-expense-note"
          className="min-w-36 flex-1"
        >
          <Input
            id="new-expense-note"
            type="text"
            value={newNote}
            aria-label="New entry note"
            placeholder="Optional note…"
            onChange={(e) => setNewNote(e.target.value)}
            className="h-8 text-xs"
          />
        </BudgetAddField>
      </BudgetAddBar>

      <BudgetTable>
        <BudgetTableHead>
          <tr>
            <th className={cn(BUDGET_TH_CLASS, "w-34")}>
              Date ({calendarSystem.toUpperCase()})
            </th>
            <th className={BUDGET_TH_CLASS}>Item</th>
            <th className={cn(BUDGET_TH_CLASS, "w-36")}>Category</th>
            <th className={cn(BUDGET_TH_CLASS, "w-36 text-right")}>
              Amount (NPR)
            </th>
            <th className={cn(BUDGET_TH_CLASS, "w-64")}>Note</th>
            <th className={cn(BUDGET_TH_CLASS, "w-10 px-1")}>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </BudgetTableHead>

        <tbody>
          {entries.length === 0 ? (
            <BudgetTableEmpty
              colSpan={6}
              message={
                hasActiveFilters
                  ? "No matching entries"
                  : "No entries yet — add one above."
              }
            />
          ) : (
            entries.map((entry) => (
              <BudgetSheetRow
                key={entry.id}
                entry={entry}
                calendarSystem={calendarSystem}
                numberFormat={numberFormat}
                onUpdate={onUpdate}
                onRequestDelete={setPendingDelete}
              />
            ))
          )}
        </tbody>
      </BudgetTable>

      <BudgetTableFooter
        left={`${entries.length} ${entries.length === 1 ? "row" : "rows"}`}
        label="Total"
        value={formatCurrency(filteredSummary.spent, numberFormat)}
      />

      <BudgetDeleteDialog
        entry={pendingDelete}
        numberFormat={numberFormat}
        isDeleting={isDeleting}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
