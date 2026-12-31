import { Check, RotateCcw, Trash2 } from "lucide-react";
import { type SubmitEvent, useState } from "react";

import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { cn } from "~/lib/utils";
import { WorkspaceFrame } from "~/shared/components/workspace-frame";

import { BudgetAddBar, BudgetAddField } from "../../components/budget-add-bar";
import { BudgetTabBar } from "../../components/budget-tab-bar";
import {
  BUDGET_TD_CLASS,
  BUDGET_TH_CLASS,
  BudgetTable,
  BudgetTableEmpty,
  BudgetTableFooter,
  BudgetTableHead,
} from "../../components/budget-table";
import { formatShortEntryDate } from "../../utils/budget-date";
import { formatAmountInput, formatCurrency } from "../../utils/budget-format";
import { useHisab } from "../hooks/use-hisab";
import type { HisabDirection } from "../types";

export function HisabView() {
  const {
    todayIso,
    calendarSystem,
    numberFormat,
    totals,
    visibleEntries,
    showSettled,
    setShowSettled,
    error,
    addEntry,
    toggleSettled,
    removeEntry,
  } = useHisab();

  const [personInput, setPersonInput] = useState("");
  const [direction, setDirection] = useState<HisabDirection>("lent");
  const [amountInput, setAmountInput] = useState("");
  const [dateInput, setDateInput] = useState(() =>
    formatShortEntryDate(todayIso, calendarSystem),
  );
  const [noteInput, setNoteInput] = useState("");

  async function handleAdd(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const ok = await addEntry({
      person: personInput,
      direction,
      amountRaw: amountInput,
      dateRaw: dateInput,
      note: noteInput,
    });
    if (ok) {
      setPersonInput("");
      setAmountInput("");
      setNoteInput("");
    }
  }

  return (
    <WorkspaceFrame className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
      <BudgetTabBar activeTab="hisab" error={error} />

      {/* Summary strip */}
      <div className="grid shrink-0 grid-cols-3 divide-x divide-border border-b border-border bg-muted/15">
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-muted-foreground">
            To Receive
          </div>
          <div className="mt-0.5 text-base font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
            {formatCurrency(totals.toReceive, numberFormat)}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-muted-foreground">
            To Pay
          </div>
          <div className="mt-0.5 text-base font-semibold text-rose-600 tabular-nums dark:text-rose-400">
            {formatCurrency(totals.toPay, numberFormat)}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-muted-foreground">
            Net Balance
          </div>
          <div className="mt-0.5 text-base font-semibold text-foreground tabular-nums">
            {formatCurrency(totals.net, numberFormat)}
          </div>
        </div>
      </div>

      <BudgetAddBar onSubmit={(event) => void handleAdd(event)}>
        <BudgetAddField
          label="Person"
          htmlFor="hisab-person"
          className="min-w-36 flex-1"
        >
          <Input
            id="hisab-person"
            value={personInput}
            onChange={(event) => setPersonInput(event.target.value)}
            placeholder="e.g., Ramesh"
            className="h-8 text-xs"
          />
        </BudgetAddField>

        <BudgetAddField label="Type" htmlFor="hisab-type" className="w-32">
          <Select
            value={direction}
            onValueChange={(value) => setDirection(value as HisabDirection)}
          >
            <SelectTrigger id="hisab-type" size="sm" className="h-8 w-full text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" align="start">
              <SelectItem value="lent" className="text-xs">
                Lent
              </SelectItem>
              <SelectItem value="borrowed" className="text-xs">
                Borrowed
              </SelectItem>
            </SelectContent>
          </Select>
        </BudgetAddField>

        <BudgetAddField
          label="Amount (NPR)"
          htmlFor="hisab-amount"
          className="w-28"
        >
          <Input
            id="hisab-amount"
            inputMode="decimal"
            value={amountInput}
            onChange={(event) =>
              setAmountInput(
                formatAmountInput(event.target.value, numberFormat),
              )
            }
            placeholder="500"
            className="h-8 font-mono text-xs tabular-nums"
          />
        </BudgetAddField>

        <BudgetAddField
          label={`Date (${calendarSystem.toUpperCase()})`}
          htmlFor="hisab-date"
          className="w-28"
        >
          <Input
            id="hisab-date"
            value={dateInput}
            onChange={(event) => setDateInput(event.target.value)}
            className="h-8 font-mono text-xs tabular-nums"
          />
        </BudgetAddField>

        <BudgetAddField
          label="Note"
          htmlFor="hisab-note"
          className="min-w-36 flex-1"
        >
          <Input
            id="hisab-note"
            value={noteInput}
            onChange={(event) => setNoteInput(event.target.value)}
            placeholder="Dinner split…"
            className="h-8 text-xs"
          />
        </BudgetAddField>
      </BudgetAddBar>

      {/* Filter strip */}
      <div className="flex shrink-0 items-center justify-between border-b border-border bg-muted/10 px-4 py-2 text-xs text-muted-foreground">
        <span className="tabular-nums">
          {visibleEntries.length}{" "}
          {visibleEntries.length === 1 ? "entry" : "entries"}
        </span>
        <label className="flex cursor-pointer items-center gap-1.5 text-xs">
          <input
            type="checkbox"
            checked={showSettled}
            onChange={(event) => setShowSettled(event.target.checked)}
            className="accent-foreground"
          />
          Show settled
        </label>
      </div>

      <BudgetTable>
        <BudgetTableHead>
          <tr>
            <th className={cn(BUDGET_TH_CLASS, "w-32 px-4")}>Date</th>
            <th className={BUDGET_TH_CLASS}>Person</th>
            <th className={cn(BUDGET_TH_CLASS, "w-32")}>Type</th>
            <th className={BUDGET_TH_CLASS}>Note</th>
            <th className={cn(BUDGET_TH_CLASS, "w-40 text-right")}>Amount</th>
            <th className={cn(BUDGET_TH_CLASS, "w-24 text-right")}>Action</th>
          </tr>
        </BudgetTableHead>
        <tbody>
          {visibleEntries.length === 0 ? (
            <BudgetTableEmpty colSpan={6} message="No Hisab entries yet." />
          ) : (
            visibleEntries.map((entry, index) => (
              <tr
                key={entry.id}
                className={cn(
                  "border-b border-border transition-colors hover:bg-muted/40",
                  index % 2 === 1 && "bg-muted/15",
                  entry.settled && "opacity-55",
                )}
              >
                <td
                  className={cn(
                    BUDGET_TD_CLASS,
                    "px-4 font-mono font-medium text-muted-foreground tabular-nums",
                  )}
                >
                  {formatShortEntryDate(entry.date, calendarSystem)}
                </td>
                <td
                  className={cn(
                    BUDGET_TD_CLASS,
                    "font-semibold text-foreground",
                  )}
                >
                  {entry.person}
                </td>
                <td className={BUDGET_TD_CLASS}>
                  <span
                    className={cn(
                      "inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1",
                      entry.direction === "lent"
                        ? "bg-emerald-500/10 text-emerald-700 ring-emerald-500/20 dark:text-emerald-400"
                        : "bg-rose-500/10 text-rose-600 ring-rose-500/20 dark:text-rose-400",
                    )}
                  >
                    {entry.direction === "lent" ? "Lent" : "Borrowed"}
                  </span>
                </td>
                <td
                  className={cn(
                    BUDGET_TD_CLASS,
                    "font-medium text-muted-foreground",
                  )}
                >
                  {entry.note || "—"}
                </td>
                <td
                  className={cn(
                    BUDGET_TD_CLASS,
                    "text-right font-mono font-bold tabular-nums",
                    entry.direction === "lent"
                      ? "text-emerald-700 dark:text-emerald-400"
                      : "text-rose-600 dark:text-rose-400",
                  )}
                >
                  {entry.direction === "lent" ? "+" : "−"}
                  {formatCurrency(entry.amount, numberFormat)}
                </td>
                <td className={BUDGET_TD_CLASS}>
                  <div className="flex items-center justify-end gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={
                        entry.settled
                          ? `Reopen ${entry.person}`
                          : `Settle ${entry.person}`
                      }
                      title={entry.settled ? "Reopen" : "Mark settled"}
                      onClick={() => void toggleSettled(entry)}
                    >
                      {entry.settled ? (
                        <RotateCcw className="size-3.5" aria-hidden="true" />
                      ) : (
                        <Check className="size-3.5" aria-hidden="true" />
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Delete ${entry.person} entry`}
                      title="Delete"
                      onClick={() => void removeEntry(entry.id)}
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </BudgetTable>

      <BudgetTableFooter
        left={`${visibleEntries.length} ${visibleEntries.length === 1 ? "entry" : "entries"}`}
        label="Net Balance"
        value={formatCurrency(totals.net, numberFormat)}
        valueClassName={
          totals.net > 0
            ? "text-emerald-700 dark:text-emerald-400"
            : totals.net < 0
              ? "text-rose-600 dark:text-rose-400"
              : undefined
        }
      />
    </WorkspaceFrame>
  );
}
