import type { ReactNode } from "react";
import { Link } from "react-router";

import { cn } from "~/lib/utils";

export type BudgetTabId = "expenses" | "recurring" | "hisab";

const BUDGET_TABS: readonly { id: BudgetTabId; label: string; to: string }[] = [
  { id: "expenses", label: "Expenses", to: "/budget" },
  { id: "recurring", label: "Recurring", to: "/budget/recurring" },
  { id: "hisab", label: "Hisab", to: "/budget/hisab" },
];

interface BudgetTabBarProps {
  activeTab: BudgetTabId;
  /** Optional right-aligned controls rendered inline in the same header row. */
  right?: ReactNode;
  /** Optional alert banner displayed directly beneath the header bar. */
  error?: string | null;
}

/**
 * Unified top header for the Budget workspace.
 *
 * Uses route links with underline active indicators so each sub-view is
 * bookmarkable while keeping the sidebar flat for the future Finance group.
 */
export function BudgetTabBar({ activeTab, right, error }: BudgetTabBarProps) {
  return (
    <>
      <header className="flex min-h-12 shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border bg-background px-4">
        <div className="flex h-12 min-w-0 items-center gap-3.5 sm:gap-6">
          <h1 className="shrink-0 text-base font-semibold tracking-tight text-foreground">
            Budget
          </h1>

          <nav
            aria-label="Budget sections"
            className="flex h-full items-stretch gap-3.5 overflow-x-auto sm:gap-5"
          >
            {BUDGET_TABS.map((tab) => {
              const isActive = tab.id === activeTab;
              return (
                <Link
                  key={tab.id}
                  to={tab.to}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "relative inline-flex items-center text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    isActive
                      ? "font-semibold text-foreground"
                      : "font-medium text-muted-foreground hover:text-foreground",
                  )}
                >
                  {tab.label}
                  {isActive ? (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-foreground"
                    />
                  ) : null}
                </Link>
              );
            })}
          </nav>
        </div>

        {right ? (
          <div className="flex flex-wrap items-center gap-2 py-2 lg:py-0">{right}</div>
        ) : null}
      </header>

      {error ? (
        <div
          role="alert"
          className="border-b border-border bg-destructive/10 px-4 py-2 text-xs text-destructive"
        >
          {error}
        </div>
      ) : null}
    </>
  );
}
