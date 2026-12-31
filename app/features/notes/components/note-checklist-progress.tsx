import { cn } from "~/lib/utils";

import type { ChecklistStats } from "../types";

interface NoteChecklistProgressProps {
  stats: ChecklistStats;
  variant?: "compact" | "bar";
  className?: string;
}

export function NoteChecklistProgress({
  stats,
  variant = "compact",
  className,
}: NoteChecklistProgressProps) {
  if (stats.total === 0) {
    return null;
  }

  const percent = Math.round((stats.checked / stats.total) * 100);
  const isComplete = stats.checked === stats.total;

  if (variant === "bar") {
    return (
      <div className={cn("flex items-center gap-2.5", className)}>
        <div
          aria-hidden="true"
          className="h-1.5 w-24 overflow-hidden rounded-full bg-muted"
        >
          <div
            className="h-full rounded-full bg-foreground transition-[width] duration-200"
            style={{ width: `${percent}%` }}
          />
        </div>
        <span
          className={cn(
            "font-mono text-[11px] tabular-nums",
            isComplete ? "font-medium text-foreground" : "text-muted-foreground",
          )}
        >
          {stats.checked}/{stats.total} done
        </span>
      </div>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-muted/50 px-1.5 py-0.5 font-mono text-[10px] tabular-nums",
        isComplete ? "text-foreground" : "text-muted-foreground",
        className,
      )}
      aria-label={`${stats.checked} of ${stats.total} checklist items completed`}
    >
      <span
        aria-hidden="true"
        className="h-1 w-6 overflow-hidden rounded-full bg-border"
      >
        <span
          className="block h-full rounded-full bg-foreground transition-[width] duration-200"
          style={{ width: `${percent}%` }}
        />
      </span>
      {stats.checked}/{stats.total}
    </span>
  );
}
