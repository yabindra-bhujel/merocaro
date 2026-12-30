import { ArrowDown, ArrowUp, Minus } from "lucide-react";

import { cn } from "~/lib/utils";

import type { TaskPriority } from "../types";

interface TaskPriorityIconProps {
  priority: TaskPriority;
  className?: string;
}

export function TaskPriorityIcon({
  priority,
  className,
}: TaskPriorityIconProps) {
  if (priority === "high") {
    return (
      <ArrowUp
        className={cn("size-3 text-rose-600 dark:text-rose-400", className)}
        aria-hidden="true"
      />
    );
  }

  if (priority === "low") {
    return (
      <ArrowDown
        className={cn("size-3 text-muted-foreground/70", className)}
        aria-hidden="true"
      />
    );
  }

  return (
    <Minus
      className={cn("size-3 text-muted-foreground/70", className)}
      aria-hidden="true"
    />
  );
}
