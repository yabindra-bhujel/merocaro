import type { ReactNode } from "react";

import { cn } from "~/lib/utils";

export const LEDGER_TH_CLASS = "border-r border-border/80 px-3 py-2.5 font-bold last:border-r-0";

export const LEDGER_TD_CLASS = "border-r border-border px-3 py-2.5 last:border-r-0";

interface LedgerTableProps {
  children: ReactNode;
  className?: string;
}

/**
 * Shared scroll container and table shell for ledger workspaces so borders,
 * header contrast, and font sizing stay consistent across features.
 */
export function LedgerTable({ children, className }: LedgerTableProps) {
  return (
    <div className="scroll-region min-h-0 flex-1 overflow-auto bg-background">
      <table className={cn("w-full border-collapse text-left text-sm", className)}>
        {children}
      </table>
    </div>
  );
}

interface LedgerTableHeadProps {
  children: ReactNode;
}

export function LedgerTableHead({ children }: LedgerTableHeadProps) {
  return (
    <thead className="sticky top-0 z-10 border-b border-border bg-muted text-xs font-bold tracking-wide text-foreground/90 uppercase">
      {children}
    </thead>
  );
}

interface LedgerTableEmptyProps {
  colSpan: number;
  message: string;
}

export function LedgerTableEmpty({ colSpan, message }: LedgerTableEmptyProps) {
  return (
    <tr className="border-b border-border/70">
      <td colSpan={colSpan} className="px-4 py-8 text-center text-sm text-muted-foreground">
        {message}
      </td>
    </tr>
  );
}

interface LedgerTableFooterProps {
  left: ReactNode;
  label: string;
  value: string;
  valueClassName?: string;
}

/** Fixed summary footer rendered outside `LedgerTable` so totals stay visible while scrolling. */
export function LedgerTableFooter({ left, label, value, valueClassName }: LedgerTableFooterProps) {
  return (
    <div className="flex h-10 shrink-0 items-center justify-between gap-4 border-t border-border bg-muted px-4 text-xs tabular-nums">
      <span className="font-medium text-muted-foreground">{left}</span>
      <div className="flex items-center gap-2">
        <span className="font-medium tracking-wide text-muted-foreground uppercase">{label}</span>
        <span className={cn("font-mono text-sm font-bold text-foreground", valueClassName)}>
          {value}
        </span>
      </div>
    </div>
  );
}
