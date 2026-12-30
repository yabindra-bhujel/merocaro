import { describe, expect, it } from "vitest";

import type { SqlDatabase, SqlParam } from "~/lib/db/database";
import { createSqliteNoteRepository } from "./sqlite-note-repository";

function createFakeDb() {
  const execCalls: { sql: string; bind?: SqlParam[] }[] = [];
  let queryHandler: (
    sql: string,
    bind?: SqlParam[],
  ) => Promise<Record<string, unknown>[]> = async () => [];

  const db: SqlDatabase = {
    async exec(sql, bind) {
      execCalls.push({ sql, bind });
    },
    query: (async (sql: string, bind?: SqlParam[]) =>
      queryHandler(sql, bind)) as unknown as SqlDatabase["query"],
  };

  return {
    db,
    execCalls,
    setQueryHandler(fn: typeof queryHandler) {
      queryHandler = fn;
    },
  };
}

describe("createSqliteNoteRepository", () => {
  it("creates schema once and performs full CRUD", async () => {
    const fake = createFakeDb();
    const repo = createSqliteNoteRepository(fake.db);

    const created = await repo.create({
      title: "Architecture",
      content: "Local SQLite",
      pinned: true,
    });
    expect(created.pinned).toBe(true);
    expect(fake.execCalls[0].sql).toContain("CREATE TABLE IF NOT EXISTS notes");
    expect(fake.execCalls[1].sql).toContain("INSERT INTO notes");

    fake.setQueryHandler(async () => [
      {
        id: created.id,
        title: "Architecture v2",
        content: "Updated",
        pinned: 0,
        created_at: created.createdAt,
        updated_at: created.updatedAt,
      },
    ]);

    const updated = await repo.update(created.id, {
      title: "Architecture v2",
      content: "Updated",
      pinned: false,
    });
    expect(updated.title).toBe("Architecture v2");
    expect(updated.pinned).toBe(false);

    const listed = await repo.list();
    expect(listed).toHaveLength(1);

    await repo.remove(created.id);
    expect(fake.execCalls.at(-1)?.sql).toContain("DELETE FROM notes");
  });
});
