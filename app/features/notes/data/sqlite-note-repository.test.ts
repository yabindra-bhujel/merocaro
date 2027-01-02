import { describe, expect, it } from "vitest";

import type { SqlDatabase, SqlParam } from "~/lib/db/database";
import { createSqliteNoteRepository } from "./sqlite-note-repository";

function createFakeDb() {
  const execCalls: { sql: string; bind?: SqlParam[] }[] = [];
  const queryCalls: { sql: string; bind?: SqlParam[] }[] = [];
  let queryHandler: (
    sql: string,
    bind?: SqlParam[],
  ) => Promise<Record<string, unknown>[]> = async () => [];

  const db: SqlDatabase = {
    async exec(sql, bind) {
      execCalls.push({ sql, bind });
    },
    query: (async (sql: string, bind?: SqlParam[]) => {
      queryCalls.push({ sql, bind });
      return queryHandler(sql, bind);
    }) as unknown as SqlDatabase["query"],
  };

  return {
    db,
    execCalls,
    queryCalls,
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
    expect(created.id).toBeTruthy();
    expect(created.pinned).toBe(true);
    expect(created.createdAt).toBe(created.updatedAt);

    expect(fake.execCalls[0].sql).toContain("CREATE TABLE IF NOT EXISTS notes");
    expect(fake.execCalls[1].sql).toContain("INSERT INTO notes");
    expect(fake.execCalls[1].bind).toEqual([
      created.id,
      "Architecture",
      "Local SQLite",
      1,
      created.createdAt,
      created.updatedAt,
    ]);

    fake.setQueryHandler(async () => [
      {
        id: created.id,
        title: "Architecture v2",
        content: "Updated",
        pinned: 0,
        created_at: created.createdAt,
        updated_at: "2026-12-30T07:00:00Z",
      },
    ]);

    const updated = await repo.update(created.id, {
      title: "Architecture v2",
      content: "Updated",
      pinned: false,
    });
    expect(updated.title).toBe("Architecture v2");
    expect(updated.pinned).toBe(false);
    expect(fake.execCalls[2].sql).toContain("UPDATE notes");
    expect(fake.execCalls[2].bind?.[0]).toBe("Architecture v2");
    expect(fake.execCalls[2].bind?.[1]).toBe("Updated");
    expect(fake.execCalls[2].bind?.[2]).toBe(0);
    expect(fake.execCalls[2].bind?.[4]).toBe(created.id);
    expect(fake.queryCalls[0].sql).toContain("WHERE id = ?");
    expect(fake.queryCalls[0].bind).toEqual([created.id]);

    const listed = await repo.list();
    expect(listed).toHaveLength(1);
    expect(fake.queryCalls[1].sql).toContain("ORDER BY pinned DESC, updated_at DESC");

    await repo.remove(created.id);
    const deleteCall = fake.execCalls.find((call) => call.sql.includes("DELETE FROM notes"));
    expect(deleteCall?.bind).toEqual([created.id]);
    expect(fake.execCalls.at(-1)?.sql).toContain("INSERT OR REPLACE INTO sync_tombstones");
    expect(fake.execCalls.at(-1)?.bind?.slice(0, 2)).toEqual([
      "notes",
      JSON.stringify([created.id]),
    ]);

    const schemaCalls = fake.execCalls.filter((call) =>
      call.sql.includes("CREATE TABLE IF NOT EXISTS notes"),
    );
    expect(schemaCalls).toHaveLength(1);
  });

  it("uses empty defaults when creating a note with no input", async () => {
    const fake = createFakeDb();
    const repo = createSqliteNoteRepository(fake.db);

    const created = await repo.create();

    expect(created.title).toBe("");
    expect(created.content).toBe("");
    expect(created.pinned).toBe(false);
    expect(fake.execCalls[1].bind?.[1]).toBe("");
    expect(fake.execCalls[1].bind?.[2]).toBe("");
    expect(fake.execCalls[1].bind?.[3]).toBe(0);
  });

  it("throws when updating a note that does not exist", async () => {
    const fake = createFakeDb();
    fake.setQueryHandler(async () => []);
    const repo = createSqliteNoteRepository(fake.db);

    await expect(
      repo.update("missing-id", {
        title: "Nope",
        content: "",
        pinned: false,
      }),
    ).rejects.toThrow("Note not found");
  });

  it("initializes schema even when list or remove is the first call", async () => {
    const fakeForList = createFakeDb();
    await createSqliteNoteRepository(fakeForList.db).list();
    expect(fakeForList.execCalls[0].sql).toContain("CREATE TABLE IF NOT EXISTS notes");

    const fakeForRemove = createFakeDb();
    await createSqliteNoteRepository(fakeForRemove.db).remove("n-1");
    expect(fakeForRemove.execCalls[0].sql).toContain("CREATE TABLE IF NOT EXISTS notes");
    expect(fakeForRemove.execCalls[1].sql).toContain("DELETE FROM notes");
  });
});
