import type { ReactNode } from "react";

import { cn } from "~/lib/utils";

export const LEDGER_TH_CLASS = "border-r border-border/80 px-3 py-2.5 font-bold last:border-r-0";

export const LEDGER_TD_CLASS = "border-r border-border px-3 py-2.5 last:border-r-0";

interface LedgerTableProps {
  children: ReactNode;
  /** Classes applied to the inner `<table>`. */
  className?: string;
  /** Classes applied to the scroll wrapper (e.g. `hidden md:block`). */
  wrapperClassName?: string;
}

/**
 * Shared scroll container and table shell for ledger workspaces so borders,
 * header contrast, and font sizing stay consistent across features.
 */
export function LedgerTable({ children, className, wrapperClassName }: LedgerTableProps) {
  return (
    <div
      className={cn(
        "scroll-region min-h-0 w-full min-w-0 max-w-full flex-1 overflow-auto bg-background max-md:flex-none max-md:flex-grow-0",
        wrapperClassName,
      )}
    >
      <table className={cn("w-full min-w-[40rem] border-collapse text-left text-sm", className)}>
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
      <td colSpan={colSpan} className="p-0 text-sm text-muted-foreground">
        <div className="sticky left-0 w-full max-w-[100dvw] px-4 py-8 text-center md:max-w-none">
          {message}
        </div>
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
