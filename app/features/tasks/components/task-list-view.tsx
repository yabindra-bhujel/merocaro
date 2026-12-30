import { AlignLeft } from "lucide-react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { cn } from "~/lib/utils";

import type { Task, TaskCalendarSystem, TaskStatus } from "../types";
import { formatDueDateForSystem } from "../utils/due-date";
import {
  formatIssueKey,
  getPriorityMeta,
  getStatusMeta,
  isTaskOverdue,
  TASK_COLUMNS,
} from "../utils/task-filters";
import { TaskPriorityIcon } from "./task-priority-icon";

interface TaskListViewProps {
  grouped: Record<TaskStatus, Task[]>;
  todayIso: string;
  calendarSystem: TaskCalendarSystem;
  hasActiveFilters: boolean;
  onSelectTask: (task: Task) => void;
  onMoveTask: (id: string, status: TaskStatus) => Promise<boolean | void>;
}

export function TaskListView({
  grouped,
  todayIso,
  calendarSystem,
  hasActiveFilters,
  onSelectTask,
  onMoveTask,
}: TaskListViewProps) {
  const items = TASK_COLUMNS.flatMap((column) => grouped[column.status]);

  return (
    <div className="scroll-region flex-1 px-4 py-4">
      <div className="mx-auto w-full max-w-4xl">
        {items.length === 0 ? (
          <div className="rounded-lg border border-border bg-background px-4 py-10 text-center text-xs text-muted-foreground">
            {hasActiveFilters ? "No matching issues" : "No issues"}
          </div>
        ) : (
          <ul
            aria-label="Issues"
            className="overflow-hidden rounded-lg border border-border bg-background"
          >
            {items.map((task) => {
              const statusMeta = getStatusMeta(task.status);
              const priorityMeta = getPriorityMeta(task.priority);
              const overdue = isTaskOverdue(task, todayIso);
              const hasDescription = task.description.trim().length > 0;
              const issueKey = formatIssueKey(task.issueNumber);

              return (
                <li
                  key={task.id}
                  className="flex items-center gap-3 border-b border-border/70 px-3.5 py-2 transition-colors last:border-b-0 hover:bg-muted/30"
                >
                  <button
                    type="button"
                    onClick={() => onSelectTask(task)}
                    className="flex min-w-0 flex-1 items-center gap-3 rounded-sm py-0.5 text-left text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <span className="w-14 shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
                      {issueKey}
                    </span>

                    <span className="flex min-w-0 flex-1 items-center gap-2">
                      <span
                        className={cn(
                          "truncate font-medium",
                          task.status === "done"
                            ? "text-muted-foreground line-through"
                            : "text-foreground",
                        )}
                      >
                        {task.title}
                      </span>
                      {hasDescription ? (
                        <AlignLeft
                          className="size-3 shrink-0 text-muted-foreground/70"
                          aria-hidden="true"
                        />
                      ) : null}
                    </span>
                  </button>

                  <Select
                    value={task.status}
                    onValueChange={(value) => {
                      void onMoveTask(task.id, value as TaskStatus);
                    }}
                  >
                    <SelectTrigger
                      size="sm"
                      aria-label={`Status for ${issueKey}`}
                      className="w-[7.25rem] shrink-0 border-transparent bg-transparent px-2 text-xs text-muted-foreground hover:border-border hover:bg-muted/50 hover:text-foreground"
                    >
                      <SelectValue>
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className={cn(
                              "size-2 shrink-0 rounded-full",
                              statusMeta.dotClass,
                            )}
                            aria-hidden="true"
                          />
                          <span>{statusMeta.label}</span>
                        </span>
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent position="popper" align="end">
                      {TASK_COLUMNS.map((column) => (
                        <SelectItem
                          key={column.status}
                          value={column.status}
                          className="text-xs"
                        >
                          <span
                            className={cn(
                              "size-2 shrink-0 rounded-full",
                              column.dotClass,
                            )}
                            aria-hidden="true"
                          />
                          <span>{column.label}</span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <span
                    className={cn(
                      "inline-flex w-16 shrink-0 items-center gap-1 text-xs",
                      priorityMeta.badgeClass,
                    )}
                  >
                    <TaskPriorityIcon priority={task.priority} />
                    <span>{priorityMeta.label}</span>
                  </span>

                  <span
                    className={cn(
                      "w-14 shrink-0 text-right text-xs tabular-nums",
                      overdue
                        ? "font-medium text-rose-600 dark:text-rose-400"
                        : "text-muted-foreground",
                    )}
                  >
                    {task.dueDate
                      ? formatDueDateForSystem(
                          task.dueDate,
                          todayIso,
                          calendarSystem,
                        )
                      : "—"}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
