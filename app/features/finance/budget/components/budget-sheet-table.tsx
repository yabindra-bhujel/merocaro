import { useRef, useState, type FormEvent } from "react";
import { Plus } from "lucide-react";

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
  formatCurrency,
  parseAmountInput,
} from "../utils/budget-format";
import {
  CELL_INPUT_CLASS,
  CELL_SELECT_TRIGGER_CLASS,
} from "./budget-cell-styles";
import { BudgetDateCellInput } from "./budget-date-cell-input";
import { BudgetDeleteDialog } from "./budget-delete-dialog";
import { BudgetSheetRow } from "./budget-sheet-row";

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

  async function handleAdd(event?: FormEvent) {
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
    <div className="scroll-region flex-1 bg-background">
      <table className="w-full border-collapse text-left">
        <thead className="sticky top-0 z-10 bg-muted/60 backdrop-blur-xs">
          <tr className="border-b border-border text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
            <th className="w-34 border-r border-border/70 px-2.5 py-2">
              Date ({calendarSystem.toUpperCase()})
            </th>
            <th className="border-r border-border/70 px-2.5 py-2">Item</th>
            <th className="w-36 border-r border-border/70 px-2.5 py-2">
              Category
            </th>
            <th className="w-36 border-r border-border/70 px-2.5 py-2 text-right">
              Amount (NPR)
            </th>
            <th className="w-64 border-r border-border/70 px-2.5 py-2">Note</th>
            <th className="w-10 px-1 py-2">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>

        <tbody>
          {entries.length === 0 ? (
            <tr className="border-b border-border/70">
              <td
                colSpan={6}
                className="px-4 py-8 text-center text-xs text-muted-foreground"
              >
                {hasActiveFilters
                  ? "No matching entries"
                  : "No entries yet — add a row below."}
              </td>
            </tr>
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

          {/* Inline quick-add sheet row */}
          <tr className="border-b border-border bg-muted/20">
            <td className="h-9 border-r border-border/70 p-0">
              <BudgetDateCellInput
                key={`${calendarSystem}-${effectiveDate}`}
                value={effectiveDate}
                calendarSystem={calendarSystem}
                ariaLabel="New entry date"
                onChange={setNewDate}
              />
            </td>
            <td className="h-9 border-r border-border/70 p-0">
              <input
                ref={addInputRef}
                type="text"
                value={newTitle}
                aria-label="New entry item"
                placeholder="Add item…"
                onChange={(e) => setNewTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void handleAdd();
                  }
                }}
                className={CELL_INPUT_CLASS}
              />
            </td>
            <td className="h-9 border-r border-border/70 p-0">
              <Select value={newCategory} onValueChange={setNewCategory}>
                <SelectTrigger
                  aria-label="New entry category"
                  className={CELL_SELECT_TRIGGER_CLASS}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper" align="start">
                  {DEFAULT_BUDGET_CATEGORIES.map((category) => (
                    <SelectItem
                      key={category}
                      value={category}
                      className="text-xs"
                    >
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </td>
            <td className="h-9 border-r border-border/70 p-0">
              <input
                type="text"
                value={newAmount}
                aria-label="New entry amount"
                inputMode="decimal"
                placeholder="0"
                aria-invalid={amountError}
                onChange={(e) => {
                  setNewAmount(e.target.value);
                  if (amountError) setAmountError(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void handleAdd();
                  }
                }}
                className={cn(
                  CELL_INPUT_CLASS,
                  "text-right font-mono tabular-nums",
                  amountError && "ring-2 ring-inset ring-destructive",
                )}
              />
            </td>
            <td className="h-9 border-r border-border/70 p-0">
              <input
                type="text"
                value={newNote}
                aria-label="New entry note"
                placeholder="Optional note"
                onChange={(e) => setNewNote(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void handleAdd();
                  }
                }}
                className={CELL_INPUT_CLASS}
              />
            </td>
            <td className="h-9 p-0 text-center">
              <button
                type="button"
                aria-label="Save new row"
                onClick={() => void handleAdd()}
                className="inline-flex size-7 items-center justify-center rounded text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
              >
                <Plus className="size-3.5" aria-hidden="true" />
              </button>
            </td>
          </tr>
        </tbody>

        <tfoot>
          <tr className="border-b border-border bg-muted/45 text-xs font-semibold">
            <td className="border-r border-border/70 px-2.5 py-2 text-muted-foreground">
              Total
            </td>
            <td
              colSpan={2}
              className="border-r border-border/70 px-2.5 py-2 font-normal text-muted-foreground tabular-nums"
            >
              {entries.length} {entries.length === 1 ? "row" : "rows"}
            </td>
            <td className="border-r border-border/70 px-2.5 py-2 text-right font-mono text-foreground tabular-nums">
              {formatCurrency(filteredSummary.spent, numberFormat)}
            </td>
            <td colSpan={2} className="px-2.5 py-2" />
          </tr>
        </tfoot>
      </table>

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
