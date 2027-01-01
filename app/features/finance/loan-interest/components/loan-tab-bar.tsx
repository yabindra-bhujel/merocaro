import type { ReactNode } from "react";
import { Link } from "react-router";

import { cn } from "~/lib/utils";

export type LoanTabId = "emi" | "interest";

const LOAN_TABS: readonly { id: LoanTabId; label: string; to: string }[] = [
  { id: "emi", label: "EMI", to: "/finance/emi" },
  { id: "interest", label: "Interest", to: "/finance/emi/interest" },
];

interface LoanTabBarProps {
  activeTab: LoanTabId;
  right?: ReactNode;
}

/**
 * Shared underline tab header for Loan & Interest tools, mirroring
 * `BudgetTabBar` so each calculator stays bookmarkable without inflating the sidebar.
 */
export function LoanTabBar({ activeTab, right }: LoanTabBarProps) {
  return (
    <header className="flex min-h-12 shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border bg-background px-4">
      <div className="flex h-12 min-w-0 items-center gap-4 sm:gap-6">
        <h1 className="shrink-0 text-sm font-semibold tracking-tight text-foreground">
          Loan & Interest
        </h1>

        <nav
          aria-label="Loan and interest sections"
          className="flex h-full items-stretch gap-4 sm:gap-5"
        >
          {LOAN_TABS.map((tab) => {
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

      {right ? <div className="flex items-center gap-2">{right}</div> : null}
    </header>
  );
}
