import type { SqlDatabase } from "~/lib/db/database";
import { getLocalDatabase } from "~/lib/db/sqlite-client";

import type {
  Task,
  TaskCreateInput,
  TaskPriority,
  TaskStatus,
  TaskUpdateInput,
} from "../types";
import type { TaskRepository } from "./task-repository";

interface TaskRow extends Record<string, unknown> {
  id: string;
  issue_number: number;
  title: string;
  description: string;
  status: string;
  priority: string;
  completed: number;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

interface TableInfoRow extends Record<string, unknown> {
  name: string;
}

interface MaxNumberRow extends Record<string, unknown> {
  max_num: number | null;
}

const TASK_COLUMNS_SQL =
  "id, issue_number, title, description, status, priority, completed, due_date, created_at, updated_at";

const CREATE_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    issue_number INTEGER NOT NULL DEFAULT 1,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'todo',
    priority TEXT NOT NULL DEFAULT 'medium',
    completed INTEGER NOT NULL DEFAULT 0,
    due_date TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
`;

const VALID_STATUSES = new Set<TaskStatus>(["todo", "in_progress", "done"]);
const VALID_PRIORITIES = new Set<TaskPriority>(["low", "medium", "high"]);

function normalizeStatus(raw: string | undefined, completed: number): TaskStatus {
  if (raw && VALID_STATUSES.has(raw as TaskStatus)) {
    return raw as TaskStatus;
  }

  return completed === 1 ? "done" : "todo";
}

function normalizePriority(raw: string | undefined): TaskPriority {
  if (raw && VALID_PRIORITIES.has(raw as TaskPriority)) {
    return raw as TaskPriority;
  }

  return "medium";
}

function mapRow(row: TaskRow): Task {
  return {
    id: row.id,
    issueNumber: row.issue_number || 1,
    title: row.title,
    description: row.description ?? "",
    status: normalizeStatus(row.status, row.completed),
    priority: normalizePriority(row.priority),
    dueDate: row.due_date,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function createSqliteTaskRepository(
  database: SqlDatabase = getLocalDatabase(),
): TaskRepository {
  let schemaReady: Promise<void> | null = null;

  function ensureSchema(): Promise<void> {
    if (!schemaReady) {
      schemaReady = (async () => {
        await database.exec(CREATE_TABLE_SQL);

        const columns = await database.query<TableInfoRow>(
          `PRAGMA table_info(tasks)`,
        );
        const names = new Set(columns.map((column) => column.name));

        if (!names.has("description")) {
          await database.exec(
            `ALTER TABLE tasks ADD COLUMN description TEXT NOT NULL DEFAULT ''`,
          );
        }
        if (!names.has("status")) {
          await database.exec(
            `ALTER TABLE tasks ADD COLUMN status TEXT NOT NULL DEFAULT 'todo'`,
          );
          await database.exec(
            `UPDATE tasks SET status = 'done' WHERE completed = 1`,
          );
        }
        if (!names.has("priority")) {
          await database.exec(
            `ALTER TABLE tasks ADD COLUMN priority TEXT NOT NULL DEFAULT 'medium'`,
          );
        }
        if (!names.has("issue_number")) {
          await database.exec(
            `ALTER TABLE tasks ADD COLUMN issue_number INTEGER NOT NULL DEFAULT 1`,
          );
        }
      })().catch((error) => {
        schemaReady = null;
        throw error;
      });
    }

    return schemaReady;
  }

  async function getById(id: string): Promise<Task> {
    const rows = await database.query<TaskRow>(
      `SELECT ${TASK_COLUMNS_SQL}
       FROM tasks
       WHERE id = ?`,
      [id],
    );

    if (rows.length === 0) {
      throw new Error("Task not found");
    }

    return mapRow(rows[0]);
  }

  return {
    async list(): Promise<Task[]> {
      await ensureSchema();
      const rows = await database.query<TaskRow>(
        `SELECT ${TASK_COLUMNS_SQL}
         FROM tasks
         ORDER BY created_at DESC`,
      );
      return rows.map(mapRow);
    },

    async create(input: TaskCreateInput): Promise<Task> {
      await ensureSchema();
      const maxRows = await database.query<MaxNumberRow>(
        `SELECT MAX(issue_number) AS max_num FROM tasks`,
      );
      const nextIssueNumber = Number(maxRows[0]?.max_num ?? 0) + 1;

      const now = new Date().toISOString();
      const status = input.status ?? "todo";
      const priority = input.priority ?? "medium";
      const task: Task = {
        id: crypto.randomUUID(),
        issueNumber: nextIssueNumber,
        title: input.title,
        description: input.description ?? "",
        status,
        priority,
        dueDate: input.dueDate ?? null,
        createdAt: now,
        updatedAt: now,
      };

      await database.exec(
        `INSERT INTO tasks (id, issue_number, title, description, status, priority, completed, due_date, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          task.id,
          task.issueNumber,
          task.title,
          task.description,
          task.status,
          task.priority,
          task.status === "done" ? 1 : 0,
          task.dueDate,
          task.createdAt,
          task.updatedAt,
        ],
      );

      return task;
    },

    async update(id: string, input: TaskUpdateInput): Promise<Task> {
      await ensureSchema();
      await database.exec(
        `UPDATE tasks
         SET title = ?, description = ?, status = ?, priority = ?, completed = ?, due_date = ?, updated_at = ?
         WHERE id = ?`,
        [
          input.title,
          input.description,
          input.status,
          input.priority,
          input.status === "done" ? 1 : 0,
          input.dueDate,
          new Date().toISOString(),
          id,
        ],
      );

      return getById(id);
    },

    async moveStatus(id: string, status: TaskStatus): Promise<Task> {
      await ensureSchema();
      await database.exec(
        `UPDATE tasks SET status = ?, completed = ?, updated_at = ? WHERE id = ?`,
        [status, status === "done" ? 1 : 0, new Date().toISOString(), id],
      );

      return getById(id);
    },

    async remove(id: string): Promise<void> {
      await ensureSchema();
      await database.exec(`DELETE FROM tasks WHERE id = ?`, [id]);
    },
  };
}
