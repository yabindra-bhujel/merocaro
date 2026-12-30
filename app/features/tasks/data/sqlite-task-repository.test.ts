import { describe, expect, it, vi } from "vitest";

import type { SqlDatabase, SqlParam } from "~/lib/db/database";

import { createSqliteTaskRepository } from "./sqlite-task-repository";

function createMockDb() {
  const exec = vi.fn<SqlDatabase["exec"]>().mockResolvedValue(undefined);
  const query = vi
    .fn<(sql: string, bind?: SqlParam[]) => Promise<Record<string, unknown>[]>>()
    .mockResolvedValue([]);

  const db: SqlDatabase = {
    exec,
    query: query as unknown as SqlDatabase["query"],
  };

  return { db, exec, query };
}

describe("createSqliteTaskRepository", () => {
  it("migrates legacy tasks table missing Jira columns and backfills done status", async () => {
    const { db, exec, query } = createMockDb();
    query
      .mockResolvedValueOnce([{ name: "id" }, { name: "title" }, { name: "completed" }])
      .mockResolvedValueOnce([]);

    const repo = createSqliteTaskRepository(db);
    await repo.list();

    const statements = exec.mock.calls.map((call) => call[0]);
    expect(statements.some((sql) => sql.includes("ADD COLUMN description"))).toBe(true);
    expect(statements.some((sql) => sql.includes("ADD COLUMN status"))).toBe(true);
    expect(statements.some((sql) => sql.includes("SET status = 'done'"))).toBe(true);
    expect(statements.some((sql) => sql.includes("ADD COLUMN priority"))).toBe(true);
    expect(statements.some((sql) => sql.includes("ADD COLUMN issue_number"))).toBe(true);
  });

  it("creates with incremented issueNumber, updates, moves status, throws on missing, and removes", async () => {
    const { db, exec, query } = createMockDb();
    const allCols = [
      { name: "id" },
      { name: "description" },
      { name: "status" },
      { name: "priority" },
      { name: "issue_number" },
    ];
    query
      .mockResolvedValueOnce(allCols)
      .mockResolvedValueOnce([{ max_num: 4 }])
      .mockResolvedValueOnce([
        {
          id: "t1",
          issue_number: 5,
          title: "Updated",
          description: "Details",
          status: "in_progress",
          priority: "high",
          completed: 0,
          due_date: "2027-01-10",
          created_at: "2026-12-30T00:00:00Z",
          updated_at: "2026-12-30T01:00:00Z",
        },
      ])
      .mockResolvedValueOnce([
        {
          id: "t1",
          issue_number: 5,
          title: "Updated",
          description: "Details",
          status: "done",
          priority: "high",
          completed: 1,
          due_date: "2027-01-10",
          created_at: "2026-12-30T00:00:00Z",
          updated_at: "2026-12-30T02:00:00Z",
        },
      ])
      .mockResolvedValueOnce([]);

    const repo = createSqliteTaskRepository(db);

    const created = await repo.create({ title: "New issue", status: "todo" });
    expect(created.issueNumber).toBe(5);
    expect(created.status).toBe("todo");
    expect(created.priority).toBe("medium");

    const updated = await repo.update("t1", {
      title: "Updated",
      description: "Details",
      status: "in_progress",
      priority: "high",
      dueDate: "2027-01-10",
    });
    expect(updated.status).toBe("in_progress");
    expect(updated.priority).toBe("high");

    const moved = await repo.moveStatus("t1", "done");
    expect(moved.status).toBe("done");

    await expect(repo.moveStatus("missing", "todo")).rejects.toThrow(
      "Task not found",
    );

    await repo.remove("t1");
    expect(exec.mock.calls.at(-1)?.[0]).toContain("DELETE FROM tasks WHERE id");
  });
});
