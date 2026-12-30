import type { Task, TaskFilters, TaskPriority, TaskStatus } from "../types";

export interface TaskColumnMeta {
  status: TaskStatus;
  label: string;
  dotClass: string;
}

export const TASK_COLUMNS: readonly TaskColumnMeta[] = [
  { status: "todo", label: "To Do", dotClass: "bg-zinc-400" },
  { status: "in_progress", label: "In Progress", dotClass: "bg-blue-500" },
  { status: "done", label: "Done", dotClass: "bg-emerald-500" },
];

export const TASK_PRIORITIES: readonly {
  value: TaskPriority;
  label: string;
  badgeClass: string;
  chipClass: string;
}[] = [
  {
    value: "low",
    label: "Low",
    badgeClass: "text-muted-foreground",
    chipClass: "bg-muted text-muted-foreground",
  },
  {
    value: "medium",
    label: "Medium",
    badgeClass: "text-muted-foreground",
    chipClass: "bg-muted text-muted-foreground",
  },
  {
    value: "high",
    label: "High",
    badgeClass: "font-medium text-rose-600 dark:text-rose-400",
    chipClass: "bg-rose-500/10 text-rose-600 dark:bg-rose-400/15 dark:text-rose-400",
  },
];

const PRIORITY_RANK: Record<TaskPriority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

const SHORT_DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

export function formatIssueKey(issueNumber: number): string {
  return `TSK-${issueNumber}`;
}

export function getStatusMeta(status: TaskStatus): TaskColumnMeta {
  return (
    TASK_COLUMNS.find((column) => column.status === status) ?? TASK_COLUMNS[0]
  );
}

export function getStatusLabel(status: TaskStatus): string {
  return getStatusMeta(status).label;
}

export function filterTasks(
  tasks: readonly Task[],
  filters: TaskFilters,
): Task[] {
  const query = filters.query.trim().toLowerCase();

  return tasks.filter((task) => {
    if (filters.status !== "all" && task.status !== filters.status) {
      return false;
    }

    if (filters.priority !== "all" && task.priority !== filters.priority) {
      return false;
    }

    if (!query) {
      return true;
    }

    const issueKey = formatIssueKey(task.issueNumber).toLowerCase();
    return (
      task.title.toLowerCase().includes(query) ||
      issueKey.includes(query) ||
      String(task.issueNumber) === query
    );
  });
}

export function getPriorityMeta(priority: TaskPriority) {
  return (
    TASK_PRIORITIES.find((item) => item.value === priority) ??
    TASK_PRIORITIES[1]
  );
}

export function groupTasksByStatus(
  tasks: readonly Task[],
): Record<TaskStatus, Task[]> {
  const grouped: Record<TaskStatus, Task[]> = {
    todo: [],
    in_progress: [],
    done: [],
  };

  for (const task of tasks) {
    grouped[task.status].push(task);
  }

  for (const status of Object.keys(grouped) as TaskStatus[]) {
    grouped[status].sort((a, b) => {
      if (status !== "done") {
        const priorityDiff =
          PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
        if (priorityDiff !== 0) {
          return priorityDiff;
        }
      }

      if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) {
        return a.dueDate.localeCompare(b.dueDate);
      }

      if (a.dueDate && !b.dueDate) return -1;
      if (!a.dueDate && b.dueDate) return 1;

      return b.createdAt.localeCompare(a.createdAt);
    });
  }

  return grouped;
}

export function isTaskOverdue(task: Task, todayIso: string): boolean {
  if (task.status === "done" || !task.dueDate) {
    return false;
  }

  return task.dueDate < todayIso;
}

export function formatDueDateLabel(dueDate: string, todayIso: string): string {
  if (dueDate === todayIso) {
    return "Today";
  }

  const [year, month, day] = dueDate.split("-").map(Number);
  return SHORT_DATE_FORMATTER.format(new Date(year, month - 1, day));
}

export function getLocalTodayIso(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
