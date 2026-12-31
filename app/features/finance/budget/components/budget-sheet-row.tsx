import { memo, useCallback, useState } from "react";
import { Trash2 } from "lucide-react";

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
} from "../types";
import { formatShortEntryDate } from "../utils/budget-date";
import {
  DEFAULT_BUDGET_CATEGORIES,
  formatAmount,
  parseAmountInput,
} from "../utils/budget-format";
import {
  CELL_INPUT_CLASS,
  CELL_SELECT_TRIGGER_CLASS,
} from "./budget-cell-styles";
import { BudgetDateCellInput } from "./budget-date-cell-input";

interface BudgetSheetRowProps {
  entry: BudgetEntry;
  calendarSystem: BudgetCalendarSystem;
  numberFormat: BudgetNumberFormat;
  onUpdate: (id: string, input: BudgetEntryInput) => Promise<boolean>;
  onRequestDelete: (entry: BudgetEntry) => void;
}

export const BudgetSheetRow = memo(function BudgetSheetRow({
  entry,
  calendarSystem,
  numberFormat,
  onUpdate,
  onRequestDelete,
}: BudgetSheetRowProps) {
  const [prevEntry, setPrevEntry] = useState(entry);
  const [titleDraft, setTitleDraft] = useState(entry.title);
  const [amountDraft, setAmountDraft] = useState(String(entry.amount));
  const [noteDraft, setNoteDraft] = useState(entry.note);
  const [editingAmount, setEditingAmount] = useState(false);
  const [editingDate, setEditingDate] = useState(false);

  // Sync local drafts when parent prop changes without remounting (preserves Tab focus).
  if (
    entry.title !== prevEntry.title ||
    entry.amount !== prevEntry.amount ||
    entry.note !== prevEntry.note
  ) {
    setPrevEntry(entry);
    if (entry.title !== prevEntry.title) setTitleDraft(entry.title);
    if (entry.amount !== prevEntry.amount) setAmountDraft(String(entry.amount));
    if (entry.note !== prevEntry.note) setNoteDraft(entry.note);
  }

  const commit = useCallback(
    async (patch: Partial<BudgetEntryInput>) => {
      const next: BudgetEntryInput = {
        date: patch.date ?? entry.date,
        title: patch.title ?? entry.title,
        category: patch.category ?? entry.category,
        amount: patch.amount ?? entry.amount,
        note: patch.note ?? entry.note,
      };

      const changed =
        next.date !== entry.date ||
        next.title !== entry.title ||
        next.category !== entry.category ||
        next.amount !== entry.amount ||
        next.note !== entry.note;

      if (!changed) {
        return;
      }

      await onUpdate(entry.id, next);
    },
    [entry, onUpdate],
  );

  async function commitAmount() {
    setEditingAmount(false);
    const parsed = parseAmountInput(amountDraft);
    if (parsed === null) {
      setAmountDraft(String(entry.amount));
      return;
    }

    setAmountDraft(String(parsed));
    await commit({ amount: parsed });
  }

  return (
    <tr className="group border-b border-border/80 bg-background transition-colors hover:bg-muted/20">
      <td className="h-9 w-34 border-r border-border/70 p-0">
        {editingDate ? (
          <BudgetDateCellInput
            value={entry.date}
            calendarSystem={calendarSystem}
            ariaLabel={`Date for ${entry.title}`}
            autoFocus
            onChange={(nextAdIso) => {
              setEditingDate(false);
              void commit({ date: nextAdIso });
            }}
            onCancel={() => setEditingDate(false)}
          />
        ) : (
          <button
            type="button"
            onClick={() => setEditingDate(true)}
            aria-label={`Edit date for ${entry.title}`}
            className="flex h-full w-full items-center px-2.5 text-left font-mono text-xs text-muted-foreground tabular-nums hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
          >
            {formatShortEntryDate(entry.date, calendarSystem)}
          </button>
        )}
      </td>

      <td className="h-9 border-r border-border/70 p-0">
        <input
          type="text"
          value={titleDraft}
          aria-label={`Item for ${entry.title}`}
          onChange={(e) => setTitleDraft(e.target.value)}
          onBlur={() => {
            const trimmed = titleDraft.trim();
            if (!trimmed) {
              setTitleDraft(entry.title);
              return;
            }
            void commit({ title: trimmed });
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.currentTarget.blur();
            } else if (e.key === "Escape") {
              setTitleDraft(entry.title);
              e.currentTarget.blur();
            }
          }}
          className={cn(CELL_INPUT_CLASS, "font-medium")}
        />
      </td>

      <td className="h-9 w-36 border-r border-border/70 p-0">
        <Select
          value={entry.category}
          onValueChange={(value) => void commit({ category: value })}
        >
          <SelectTrigger
            aria-label={`Category for ${entry.title}`}
            className={CELL_SELECT_TRIGGER_CLASS}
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
      </td>

      <td className="h-9 w-36 border-r border-border/70 p-0">
        {editingAmount ? (
          <input
            type="text"
            value={amountDraft}
            autoFocus
            aria-label={`Amount for ${entry.title}`}
            inputMode="decimal"
            placeholder="0"
            onChange={(e) => setAmountDraft(e.target.value)}
            onBlur={() => void commitAmount()}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.currentTarget.blur();
              } else if (e.key === "Escape") {
                setAmountDraft(String(entry.amount));
                setEditingAmount(false);
              }
            }}
            className={cn(
              CELL_INPUT_CLASS,
              "text-right font-mono tabular-nums",
            )}
          />
        ) : (
          <button
            type="button"
            onClick={() => {
              setAmountDraft(String(entry.amount));
              setEditingAmount(true);
            }}
            aria-label={`Edit amount for ${entry.title}`}
            className="flex h-full w-full items-center justify-end px-2.5 font-mono text-xs font-medium text-foreground tabular-nums focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
          >
            {formatAmount(entry.amount, numberFormat)}
          </button>
        )}
      </td>

      <td className="h-9 w-64 border-r border-border/70 p-0">
        <input
          type="text"
          value={noteDraft}
          aria-label={`Note for ${entry.title}`}
          placeholder="—"
          onChange={(e) => setNoteDraft(e.target.value)}
          onBlur={() => void commit({ note: noteDraft.trim() })}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.currentTarget.blur();
            } else if (e.key === "Escape") {
              setNoteDraft(entry.note);
              e.currentTarget.blur();
            }
          }}
          className={cn(CELL_INPUT_CLASS, "text-muted-foreground")}
        />
      </td>

      <td className="h-9 w-10 p-0 text-center">
        <button
          type="button"
          aria-label={`Delete ${entry.title}`}
          onClick={() => onRequestDelete(entry)}
          className="inline-flex size-7 items-center justify-center rounded text-muted-foreground opacity-35 transition-all group-hover:opacity-100 hover:bg-destructive/10 hover:text-destructive focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-ring"
        >
          <Trash2 className="size-3.5" aria-hidden="true" />
        </button>
      </td>
    </tr>
  );
});
