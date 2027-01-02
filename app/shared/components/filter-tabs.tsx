import { cn } from "~/lib/utils";

export interface FilterTabItem<T extends string> {
  id: T;
  label: string;
  count?: number;
}

interface FilterTabsProps<T extends string> {
  ariaLabel: string;
  tabs: readonly FilterTabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: "sm" | "md";
  countFormat?: "parens" | "badge";
  className?: string;
}

/**
 * Shared accessible underline filter tablist (`role="tablist"` + `role="tab"`).
 */
export function FilterTabs<T extends string>({
  ariaLabel,
  tabs,
  value,
  onChange,
  size = "sm",
  countFormat = "parens",
  className,
}: FilterTabsProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn("flex items-center gap-1 overflow-x-auto overflow-y-hidden", className)}
    >
      {tabs.map((tab) => {
        const isActive = value === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={cn(
              "-mb-px inline-flex items-center border-b-2 font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-ring",
              size === "md" ? "h-10 gap-1.5 px-2.5 text-sm sm:px-3" : "h-9 px-2.5 text-xs",
              isActive
                ? "border-foreground text-foreground"
                : "border-transparent text-muted-foreground hover:border-border hover:text-foreground",
            )}
          >
            {countFormat === "badge" ? (
              <>
                <span>{tab.label}</span>
                {tab.count !== undefined && tab.count > 0 ? (
                  <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                    {tab.count}
                  </span>
                ) : null}
              </>
            ) : (
              <>
                {tab.label}
                {tab.count !== undefined ? ` (${tab.count})` : null}
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}
