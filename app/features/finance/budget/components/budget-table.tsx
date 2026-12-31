import type { ReactNode } from "react";

import { cn } from "~/lib/utils";

export const BUDGET_TH_CLASS =
  "border-r border-border/80 px-3 py-2.5 font-bold last:border-r-0";

export const BUDGET_TD_CLASS =
  "border-r border-border px-3 py-2.5 last:border-r-0";

interface BudgetTableProps {
  children: ReactNode;
  className?: string;
}

/**
 * Shared scroll container and table shell for Expenses, Recurring, and Hisab
 * so borders, header contrast, and font sizing stay consistent across tabs.
 */
export function BudgetTable({ children, className }: BudgetTableProps) {
  return (
    <div className="scroll-region min-h-0 flex-1 overflow-auto bg-background">
      <table className={cn("w-full border-collapse text-left text-sm", className)}>
        {children}
      </table>
    </div>
  );
}

interface BudgetTableHeadProps {
  children: ReactNode;
}

export function BudgetTableHead({ children }: BudgetTableHeadProps) {
  return (
    <thead className="sticky top-0 z-10 border-b border-border bg-muted text-xs font-bold tracking-wide text-foreground/90 uppercase">
      {children}
    </thead>
  );
}

interface BudgetTableEmptyProps {
  colSpan: number;
  message: string;
}

export function BudgetTableEmpty({ colSpan, message }: BudgetTableEmptyProps) {
  return (
    <tr className="border-b border-border/70">
      <td
        colSpan={colSpan}
        className="px-4 py-8 text-center text-sm text-muted-foreground"
      >
        {message}
      </td>
    </tr>
  );
}

interface BudgetTableFooterProps {
  left: ReactNode;
  label: string;
  value: string;
  valueClassName?: string;
}

/** Fixed summary footer rendered outside `BudgetTable` so totals stay visible while scrolling. */
export function BudgetTableFooter({
  left,
  label,
  value,
  valueClassName,
}: BudgetTableFooterProps) {
  return (
    <div className="flex h-10 shrink-0 items-center justify-between gap-4 border-t border-border bg-muted px-4 text-xs tabular-nums">
      <span className="font-medium text-muted-foreground">{left}</span>
      <div className="flex items-center gap-2">
        <span className="font-medium tracking-wide text-muted-foreground uppercase">
          {label}
        </span>
        <span
          className={cn("font-mono text-sm font-bold text-foreground", valueClassName)}
        >
          {value}
        </span>
      </div>
    </div>
  );
}
