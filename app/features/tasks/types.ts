export type TaskStatus = "todo" | "in_progress" | "done";
export type TaskPriority = "low" | "medium" | "high";
export type TaskViewMode = "board" | "list";
export type TaskCalendarSystem = "ad" | "bs";

export interface TaskFilters {
  query: string;
  status: TaskStatus | "all";
  priority: TaskPriority | "all";
}

export interface Task {
  id: string;
  issueNumber: number;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null; // YYYY-MM-DD or null
  createdAt: string;
  updatedAt: string;
}

export interface TaskCreateInput {
  title: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  description?: string;
  dueDate?: string | null;
}

export interface TaskUpdateInput {
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
}
