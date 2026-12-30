import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import type { TaskRepository } from "../data/task-repository";
import type { Task, TaskCreateInput } from "../types";
import { useTasks } from "./use-tasks";

function createMemoryRepository(): TaskRepository {
  const store = new Map<string, Task>();
  let seq = 1;

  return {
    async list() {
      return [...store.values()];
    },
    async create(input: TaskCreateInput) {
      const now = new Date(Date.UTC(2026, 11, 30, 0, 0, seq)).toISOString();
      const task: Task = {
        id: `t-${seq}`,
        issueNumber: seq++,
        title: input.title,
        description: input.description ?? "",
        status: input.status ?? "todo",
        priority: input.priority ?? "medium",
        dueDate: input.dueDate ?? null,
        createdAt: now,
        updatedAt: now,
      };
      store.set(task.id, task);
      return task;
    },
    async update(id, input) {
      const updated = { ...store.get(id)!, ...input };
      store.set(id, updated);
      return updated;
    },
    async moveStatus(id, status) {
      const updated = { ...store.get(id)!, status };
      store.set(id, updated);
      return updated;
    },
    async remove(id) {
      store.delete(id);
    },
  };
}

describe("useTasks", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("defaults to board view, persists view mode, and supports full issue CRUD", async () => {
    const repo = createMemoryRepository();
    const { result } = renderHook(() => useTasks(repo));

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.view).toBe("board");

    act(() => {
      result.current.setView("list");
    });
    expect(window.localStorage.getItem("slate.tasks.view")).toBe("list");

    await act(async () => {
      await result.current.addTask({ title: "  " });
      await result.current.addTask({ title: "Ship v0.2", priority: "high" });
    });
    expect(result.current.openCount).toBe(1);
    expect(result.current.grouped.todo).toHaveLength(1);

    const id = result.current.grouped.todo[0].id;
    await act(async () => {
      await result.current.moveTask(id, "in_progress");
    });
    expect(result.current.grouped.in_progress).toHaveLength(1);

    await act(async () => {
      await result.current.updateTask(id, {
        title: "Ship v0.2 release",
        description: "Checklist",
        status: "done",
        priority: "high",
        dueDate: null,
      });
    });
    expect(result.current.openCount).toBe(0);
    expect(result.current.grouped.done[0].title).toBe("Ship v0.2 release");

    await act(async () => {
      await result.current.removeTask(id);
    });
    expect(result.current.tasks).toHaveLength(0);
  });
});
