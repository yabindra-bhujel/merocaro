import { ArrowDownLeft, ArrowUpRight, ListFilter } from "lucide-react";

import { formatCurrency, formatSignedCurrency, type CurrencyNumberFormat } from "~/lib/currency";
import { cn } from "~/lib/utils";

import type { CalendarMonthMoneySummary } from "../types";

interface CalendarCashStripProps {
  summary: CalendarMonthMoneySummary;
  numberFormat: CurrencyNumberFormat;
  upcomingCount: number;
  onOpenMonthCash?: () => void;
}

/**
 * Compact monthly cash-flow summary strip shown directly below the calendar toolbar
 * so inflows, outflows, net flow, and overdue count are visible at a glance on mobile and desktop.
 */
export function CalendarCashStrip({
  summary,
  numberFormat,
  upcomingCount,
  onOpenMonthCash,
}: CalendarCashStripProps) {
  if (summary.moneyItemCount === 0) {
    return null;
  }

  return (
    <div
      aria-label="Month cash flow summary"
      className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-b border-border bg-muted/15 px-3 py-1.5 text-xs tabular-nums sm:px-4"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
          <ArrowDownLeft className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="text-[11px] font-normal text-muted-foreground">In</span>
          <span>+{formatCurrency(summary.totalInflow, numberFormat)}</span>
        </span>

        <span className="inline-flex items-center gap-1 font-medium text-rose-700 dark:text-rose-400">
          <ArrowUpRight className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="text-[11px] font-normal text-muted-foreground">Out</span>
          <span>-{formatCurrency(summary.totalOutflow, numberFormat)}</span>
        </span>

        <span
          className={cn(
            "inline-flex items-center gap-1 border-l border-border pl-3 font-semibold",
            summary.totalNetCashFlow >= 0
              ? "text-emerald-700 dark:text-emerald-400"
              : "text-rose-700 dark:text-rose-400",
          )}
        >
          <span className="text-[11px] font-normal text-muted-foreground">Net</span>
          <span>{formatSignedCurrency(summary.totalNetCashFlow, numberFormat)}</span>
        </span>

        {summary.overdueCount > 0 ? (
          <span className="inline-flex rounded-full bg-rose-500/12 px-2 py-0.5 text-[10px] font-semibold text-rose-700 dark:text-rose-400">
            {summary.overdueCount} overdue
          </span>
        ) : null}
      </div>

      {onOpenMonthCash ? (
        <button
          type="button"
          onClick={onOpenMonthCash}
          className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          <ListFilter className="size-3" aria-hidden="true" />
          {upcomingCount > 0
            ? `${upcomingCount} due · ${summary.moneyItemCount} total`
            : `${summary.moneyItemCount} items`}
        </button>
      ) : null}
    </div>
  );
}
