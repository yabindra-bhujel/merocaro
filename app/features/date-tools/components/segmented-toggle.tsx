import { cn } from "~/lib/utils";

export interface SegmentedToggleOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedToggleProps<T extends string> {
  ariaLabel: string;
  options: readonly SegmentedToggleOption<T>[];
  value: T;
  onChange: (next: T) => void;
  size?: "sm" | "xs";
  className?: string;
}

export function SegmentedToggle<T extends string>({
  ariaLabel,
  options,
  value,
  onChange,
  size = "xs",
  className,
}: SegmentedToggleProps<T>) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn(
        "flex shrink-0 items-center rounded-md border border-border bg-muted/50 p-0.5",
        className,
      )}
    >
      {options.map((option) => {
        const isActive = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(option.value)}
            className={cn(
              "rounded-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
              size === "sm" ? "px-2.5 py-1 text-xs" : "px-2 py-0.5 text-[11px]",
              isActive
                ? "bg-background font-medium text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
