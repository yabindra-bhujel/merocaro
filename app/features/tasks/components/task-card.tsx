import { memo } from "react";
import { AlignLeft } from "lucide-react";

import { cn } from "~/lib/utils";

import type { Task, TaskCalendarSystem } from "../types";
import { formatDueDateForSystem } from "../utils/due-date";
import {
  formatIssueKey,
  getPriorityMeta,
  isTaskOverdue,
} from "../utils/task-filters";
import { TaskPriorityIcon } from "./task-priority-icon";

interface TaskCardProps {
  task: Task;
  todayIso: string;
  calendarSystem: TaskCalendarSystem;
  isDragging?: boolean;
  onSelect: (task: Task) => void;
  onDragStart: (taskId: string) => void;
  onDragEnd: () => void;
}

export const TaskCard = memo(function TaskCard({
  task,
  todayIso,
  calendarSystem,
  isDragging = false,
  onSelect,
  onDragStart,
  onDragEnd,
}: TaskCardProps) {
  const priorityMeta = getPriorityMeta(task.priority);
  const overdue = isTaskOverdue(task, todayIso);
  const hasDescription = task.description.trim().length > 0;

  return (
    <button
      type="button"
      draggable
      data-task-id={task.id}
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", task.id);
        e.dataTransfer.effectAllowed = "move";
        onDragStart(task.id);
      }}
      onDragEnd={onDragEnd}
      onClick={() => onSelect(task)}
      className={cn(
        "flex w-full flex-col gap-2.5 rounded-lg border border-foreground/15 bg-background p-3 text-left shadow-[0_1px_2px_0_rgb(0_0_0_/_0.04)] transition-all hover:border-foreground/30 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring dark:bg-card",
        isDragging && "opacity-40",
      )}
    >
      <p
        className={cn(
          "text-[13.5px] leading-snug font-medium tracking-[-0.005em]",
          task.status === "done"
            ? "text-muted-foreground line-through"
            : "text-foreground",
        )}
      >
        {task.title}
      </p>

      <div className="flex items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-2">
          <span className="font-mono text-muted-foreground/85 tabular-nums">
            {formatIssueKey(task.issueNumber)}
          </span>
          <span
            className={cn(
              "inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 leading-none font-medium",
              priorityMeta.chipClass,
            )}
          >
            <TaskPriorityIcon priority={task.priority} />
            <span>{priorityMeta.label}</span>
          </span>
          {hasDescription ? (
            <AlignLeft
              className="size-3 text-muted-foreground/70"
              aria-hidden="true"
            />
          ) : null}
        </div>

        {task.dueDate ? (
          <span
            className={cn(
              "tabular-nums",
              overdue
                ? "font-medium text-rose-600 dark:text-rose-400"
                : "text-muted-foreground",
            )}
          >
            {formatDueDateForSystem(task.dueDate, todayIso, calendarSystem)}
          </span>
        ) : null}
      </div>
    </button>
  );
});
