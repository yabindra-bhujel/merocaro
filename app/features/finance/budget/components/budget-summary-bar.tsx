import { useRef, useState, type SubmitEvent } from "react";

import { cn } from "~/lib/utils";

import type { BudgetNumberFormat, BudgetSummary } from "../types";
import { formatCurrency, parseAmountInput } from "../utils/budget-format";

interface BudgetSummaryBarProps {
  summary: BudgetSummary;
  previousBudgetLimit: number | null;
  numberFormat: BudgetNumberFormat;
  onSaveLimit: (amount: number | null) => Promise<boolean>;
}

export function BudgetSummaryBar({
  summary,
  previousBudgetLimit,
  numberFormat,
  onSaveLimit,
}: BudgetSummaryBarProps) {
  const [editingLimit, setEditingLimit] = useState(false);
  const [limitDraft, setLimitDraft] = useState("");
  const [limitError, setLimitError] = useState<string | null>(null);
  const savingLimitRef = useRef(false);

  const usedPercent =
    summary.budgetLimit !== null && summary.budgetLimit > 0
      ? Math.min(100, Math.round((summary.spent / summary.budgetLimit) * 100))
      : 0;
  const isOverBudget = summary.remaining !== null && summary.remaining < 0;

  function openLimitEditor() {
    setLimitDraft(summary.budgetLimit !== null ? String(summary.budgetLimit) : "");
    setLimitError(null);
    setEditingLimit(true);
  }

  async function commitLimit(event?: SubmitEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (savingLimitRef.current || !editingLimit) {
      return;
    }

    const trimmed = limitDraft.trim();
    savingLimitRef.current = true;
    try {
      if (!trimmed) {
        await onSaveLimit(null);
        setEditingLimit(false);
        setLimitError(null);
        return;
      }

      const parsed = parseAmountInput(trimmed);
      if (parsed === null) {
        setLimitError("Invalid amount");
        return;
      }

      const ok = await onSaveLimit(parsed > 0 ? parsed : null);
      if (ok) {
        setEditingLimit(false);
        setLimitError(null);
      }
    } finally {
      savingLimitRef.current = false;
    }
  }

  return (
    <div className="grid shrink-0 grid-cols-2 border-b border-border bg-muted/30 sm:grid-cols-3">
      <div className="flex flex-col gap-0.5 border-r border-b border-border px-3 py-2.5 sm:border-b-0 sm:px-4 sm:py-3">
        <span className="text-[11px] font-medium text-muted-foreground">Monthly budget</span>
        {editingLimit ? (
          <form onSubmit={(e) => void commitLimit(e)} className="flex flex-col gap-1">
            <input
              type="text"
              value={limitDraft}
              autoFocus
              aria-label="Monthly budget limit"
              inputMode="decimal"
              placeholder="e.g. 50000"
              onChange={(e) => setLimitDraft(e.target.value)}
              onBlur={() => void commitLimit()}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setEditingLimit(false);
                  setLimitError(null);
                }
              }}
              className="h-8 w-full max-w-48 rounded border border-ring bg-background px-1.5 text-base font-medium text-foreground tabular-nums focus:outline-none md:h-6 md:text-sm"
            />
            {limitError ? (
              <span role="alert" className="text-[10px] text-destructive">
                {limitError}
              </span>
            ) : null}
          </form>
        ) : (
          <div className="flex items-baseline gap-2.5">
            <button
              type="button"
              onClick={openLimitEditor}
              aria-label="Edit monthly budget"
              className="w-fit rounded-sm text-left text-base font-semibold tracking-tight text-foreground tabular-nums transition-colors hover:text-foreground/75 focus-visible:outline-2 focus-visible:outline-ring"
            >
              {summary.budgetLimit !== null
                ? formatCurrency(summary.budgetLimit, numberFormat)
                : "Set budget"}
            </button>
            {summary.budgetLimit === null && previousBudgetLimit !== null ? (
              <button
                type="button"
                onClick={() => void onSaveLimit(previousBudgetLimit)}
                className="text-[11px] text-muted-foreground underline decoration-border underline-offset-2 transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
              >
                Use {formatCurrency(previousBudgetLimit, numberFormat)}
              </button>
            ) : null}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-0.5 border-b border-border px-3 py-2.5 sm:border-r sm:border-b-0 sm:px-4 sm:py-3">
        <span className="text-[11px] font-medium text-muted-foreground">Spent</span>
        <span className="text-base font-semibold tracking-tight text-foreground tabular-nums">
          {formatCurrency(summary.spent, numberFormat)}
        </span>
      </div>

      <div className="col-span-2 flex flex-col gap-1 px-3 py-2.5 sm:col-span-1 sm:px-4 sm:py-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-muted-foreground">Remaining</span>
          {summary.budgetLimit !== null ? (
            <span className="text-[11px] text-muted-foreground tabular-nums">
              {usedPercent}% used
            </span>
          ) : null}
        </div>
        <span
          className={cn(
            "text-base leading-none font-semibold tracking-tight tabular-nums",
            summary.remaining === null
              ? "text-muted-foreground"
              : isOverBudget
                ? "text-rose-600 dark:text-rose-400"
                : "text-emerald-700 dark:text-emerald-400",
          )}
        >
          {summary.remaining === null
            ? "—"
            : isOverBudget
              ? `${formatCurrency(Math.abs(summary.remaining), numberFormat)} over`
              : `${formatCurrency(summary.remaining, numberFormat)} left`}
        </span>
        {summary.budgetLimit !== null ? (
          <div
            aria-hidden="true"
            className="mt-0.5 h-1 w-full overflow-hidden rounded-full bg-border/80"
          >
            <div
              className={cn(
                "h-full rounded-full transition-all",
                isOverBudget ? "bg-rose-500" : "bg-emerald-600/80 dark:bg-emerald-400/80",
              )}
              style={{ width: `${usedPercent}%` }}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
