import { describe, expect, it } from "vitest";

import type { Task } from "../types";
import {
  filterTasks,
  formatDueDateLabel,
  formatIssueKey,
  getLocalTodayIso,
  getPriorityMeta,
  getStatusLabel,
  getStatusMeta,
  groupTasksByStatus,
  isTaskOverdue,
  TASK_COLUMNS,
} from "./task-filters";

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: "t1",
    issueNumber: 1,
    title: "Task",
    description: "",
    status: "todo",
    priority: "medium",
    dueDate: null,
    createdAt: "2026-12-30T00:00:00Z",
    updatedAt: "2026-12-30T00:00:00Z",
    ...overrides,
  };
}

describe("task-filters", () => {
  it("exposes classic Jira columns and formats issue keys, status, and priority", () => {
    expect(TASK_COLUMNS.map((col) => col.status)).toEqual([
      "todo",
      "in_progress",
      "done",
    ]);
    expect(formatIssueKey(12)).toBe("TSK-12");
    expect(getStatusLabel("in_progress")).toBe("In Progress");
    expect(getStatusMeta("done").dotClass).toBe("bg-emerald-500");
    expect(getPriorityMeta("high").label).toBe("High");
    expect(getPriorityMeta("low").label).toBe("Low");
  });

  it("filters tasks by search query (title or issue key), status, and priority", () => {
    const list = [
      makeTask({
        id: "t1",
        issueNumber: 1,
        title: "Design landing page",
        status: "todo",
        priority: "high",
      }),
      makeTask({
        id: "t2",
        issueNumber: 2,
        title: "Fix SQLite migration",
        status: "in_progress",
        priority: "medium",
      }),
      makeTask({
        id: "t3",
        issueNumber: 12,
        title: "Write docs",
        status: "done",
        priority: "low",
      }),
    ];

    expect(
      filterTasks(list, { query: "landing", status: "all", priority: "all" }).map(
        (t) => t.id,
      ),
    ).toEqual(["t1"]);
    expect(
      filterTasks(list, { query: "tsk-12", status: "all", priority: "all" }).map(
        (t) => t.id,
      ),
    ).toEqual(["t3"]);
    expect(
      filterTasks(list, { query: "", status: "in_progress", priority: "all" }).map(
        (t) => t.id,
      ),
    ).toEqual(["t2"]);
    expect(
      filterTasks(list, { query: "", status: "all", priority: "high" }).map(
        (t) => t.id,
      ),
    ).toEqual(["t1"]);
    expect(
      filterTasks(list, { query: "sqlite", status: "done", priority: "all" }),
    ).toEqual([]);
  });

  it("groups tasks by status and sorts open columns by priority, due date, then newest", () => {
    const grouped = groupTasksByStatus([
      makeTask({ id: "low", priority: "low", status: "todo" }),
      makeTask({
        id: "high-late",
        priority: "high",
        dueDate: "2027-01-10",
        status: "todo",
      }),
      makeTask({
        id: "high-early",
        priority: "high",
        dueDate: "2026-12-31",
        status: "todo",
      }),
      makeTask({ id: "wip", status: "in_progress", priority: "medium" }),
      makeTask({ id: "done", status: "done", priority: "high" }),
    ]);

    expect(grouped.todo.map((t) => t.id)).toEqual([
      "high-early",
      "high-late",
      "low",
    ]);
    expect(grouped.in_progress.map((t) => t.id)).toEqual(["wip"]);
    expect(grouped.done.map((t) => t.id)).toEqual(["done"]);
  });

  it("detects overdue tasks and formats due date labels", () => {
    expect(
      isTaskOverdue(
        makeTask({ dueDate: "2026-12-29", status: "in_progress" }),
        "2026-12-30",
      ),
    ).toBe(true);
    expect(
      isTaskOverdue(
        makeTask({ dueDate: "2026-12-29", status: "done" }),
        "2026-12-30",
      ),
    ).toBe(false);
    expect(
      isTaskOverdue(
        makeTask({ dueDate: "2026-12-30", status: "todo" }),
        "2026-12-30",
      ),
    ).toBe(false);

    expect(formatDueDateLabel("2026-12-30", "2026-12-30")).toBe("Today");
    expect(formatDueDateLabel("2027-01-05", "2026-12-30")).toBe("Jan 5");
    expect(getLocalTodayIso(new Date(2026, 11, 30))).toBe("2026-12-30");
  });
});
