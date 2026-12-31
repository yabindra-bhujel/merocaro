import { Check, Pause, Play, Plus, Trash2 } from "lucide-react";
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
import {
  DEFAULT_BUDGET_CATEGORIES,
  formatAmountInput,
  formatCurrency,
} from "../../utils/budget-format";
import { useRecurring } from "../hooks/use-recurring";

export function RecurringView() {
  const {
    numberFormat,
    currentPeriodLabel,
    items,
    appliedIds,
    applyingId,
    activeMonthlyTotal,
    pendingCount,
    error,
    addItem,
    applyOne,
    applyAllPending,
    toggleActive,
    removeItem,
  } = useRecurring();

  const [titleInput, setTitleInput] = useState("");
  const [categoryInput, setCategoryInput] = useState("Bills");
  const [amountInput, setAmountInput] = useState("");
  const [noteInput, setNoteInput] = useState("");

  async function handleAdd(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const ok = await addItem({
      title: titleInput,
      category: categoryInput,
      amountRaw: amountInput,
      note: noteInput,
    });
    if (ok) {
      setTitleInput("");
      setAmountInput("");
      setNoteInput("");
    }
  }

  return (
    <WorkspaceFrame className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
      <BudgetTabBar activeTab="recurring" error={error} />

      {/* Summary bar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/15 px-4 py-3">
        <div className="flex items-center gap-6 tabular-nums">
          <div>
            <div className="text-[11px] font-medium text-muted-foreground">
              Monthly Fixed Total
            </div>
            <div className="text-base font-semibold text-foreground">
              {formatCurrency(activeMonthlyTotal, numberFormat)}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-muted-foreground">
              {currentPeriodLabel}
            </div>
            <div className="text-sm font-medium text-muted-foreground">
              {pendingCount === 0
                ? "All active items added"
                : `${pendingCount} pending`}
            </div>
          </div>
        </div>

        <Button
          type="button"
          size="sm"
          disabled={pendingCount === 0 || Boolean(applyingId)}
          onClick={() => void applyAllPending()}
        >
          <Plus className="size-3.5" aria-hidden="true" />
          Add pending to {currentPeriodLabel}
        </Button>
      </div>

      <BudgetAddBar onSubmit={(event) => void handleAdd(event)}>
        <BudgetAddField
          label="Item"
          htmlFor="recurring-title"
          className="min-w-44 flex-1"
        >
          <Input
            id="recurring-title"
            value={titleInput}
            onChange={(event) => setTitleInput(event.target.value)}
            placeholder="e.g., Room Rent, Internet"
            className="h-8 text-xs"
          />
        </BudgetAddField>

        <BudgetAddField
          label="Category"
          htmlFor="recurring-category"
          className="w-36"
        >
          <Select value={categoryInput} onValueChange={setCategoryInput}>
            <SelectTrigger
              id="recurring-category"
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
          htmlFor="recurring-amount"
          className="w-32"
        >
          <Input
            id="recurring-amount"
            inputMode="decimal"
            value={amountInput}
            onChange={(event) =>
              setAmountInput(
                formatAmountInput(event.target.value, numberFormat),
              )
            }
            placeholder="15000"
            className="h-8 font-mono text-xs tabular-nums"
          />
        </BudgetAddField>

        <BudgetAddField
          label="Note"
          htmlFor="recurring-note"
          className="min-w-36 flex-1"
        >
          <Input
            id="recurring-note"
            value={noteInput}
            onChange={(event) => setNoteInput(event.target.value)}
            placeholder="Optional note…"
            className="h-8 text-xs"
          />
        </BudgetAddField>
      </BudgetAddBar>

      <BudgetTable>
        <BudgetTableHead>
          <tr>
            <th className={cn(BUDGET_TH_CLASS, "px-4")}>Item</th>
            <th className={cn(BUDGET_TH_CLASS, "w-36")}>Category</th>
            <th className={cn(BUDGET_TH_CLASS, "w-40 text-right")}>Amount</th>
            <th className={cn(BUDGET_TH_CLASS, "w-44")}>
              {currentPeriodLabel}
            </th>
            <th className={cn(BUDGET_TH_CLASS, "w-24 text-right")}>Action</th>
          </tr>
        </BudgetTableHead>
        <tbody>
          {items.length === 0 ? (
            <BudgetTableEmpty
              colSpan={5}
              message="No recurring expenses yet. Add rent, internet, or utility bills."
            />
          ) : (
            items.map((item, index) => {
              const isApplied = appliedIds.has(item.id);
              return (
                <tr
                  key={item.id}
                  className={cn(
                    "border-b border-border transition-colors hover:bg-muted/40",
                    index % 2 === 1 && "bg-muted/15",
                    !item.active && "opacity-55",
                  )}
                >
                  <td className={cn(BUDGET_TD_CLASS, "px-4")}>
                    <div className="font-semibold text-foreground">
                      {item.title}
                    </div>
                    {item.note ? (
                      <div className="text-xs text-muted-foreground">
                        {item.note}
                      </div>
                    ) : null}
                  </td>
                  <td
                    className={cn(
                      BUDGET_TD_CLASS,
                      "font-medium text-muted-foreground",
                    )}
                  >
                    {item.category}
                  </td>
                  <td
                    className={cn(
                      BUDGET_TD_CLASS,
                      "text-right font-mono font-bold text-foreground tabular-nums",
                    )}
                  >
                    {formatCurrency(item.amount, numberFormat)}
                  </td>
                  <td className={BUDGET_TD_CLASS}>
                    {!item.active ? (
                      <span className="inline-flex rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground ring-1 ring-border">
                        Paused
                      </span>
                    ) : isApplied ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-500/20 dark:text-emerald-400">
                        <Check className="size-3" aria-hidden="true" />
                        Added
                      </span>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        disabled={applyingId === item.id}
                        onClick={() => void applyOne(item)}
                      >
                        Add to month
                      </Button>
                    )}
                  </td>
                  <td className={BUDGET_TD_CLASS}>
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={
                          item.active
                            ? `Pause ${item.title}`
                            : `Resume ${item.title}`
                        }
                        title={item.active ? "Pause" : "Resume"}
                        onClick={() => void toggleActive(item)}
                      >
                        {item.active ? (
                          <Pause className="size-3.5" aria-hidden="true" />
                        ) : (
                          <Play className="size-3.5" aria-hidden="true" />
                        )}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Delete ${item.title}`}
                        title="Delete"
                        onClick={() => void removeItem(item.id)}
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </BudgetTable>

      <BudgetTableFooter
        left={`${items.length} ${items.length === 1 ? "item" : "items"}`}
        label="Monthly Fixed"
        value={formatCurrency(activeMonthlyTotal, numberFormat)}
      />
    </WorkspaceFrame>
  );
}
