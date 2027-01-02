import { describe, expect, it } from "vitest";

import type { SqlDatabase, SqlParam } from "~/lib/db/database";
import { mapHisabRow, normalizeHisabDirection } from "./hisab-schema";
import { createSqliteHisabRepository } from "./sqlite-hisab-repository";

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

describe("hisab-schema helpers", () => {
  it("normalizes direction and maps database rows safely", () => {
    expect(normalizeHisabDirection("borrowed")).toBe("borrowed");
    expect(normalizeHisabDirection("lent")).toBe("lent");
    expect(normalizeHisabDirection("unknown")).toBe("lent");

    const mapped = mapHisabRow({
      id: "h-1",
      person: "  Sita  ",
      direction: "invalid",
      amount: -50,
      date: "2026-12-30",
      note: null as unknown as string,
      settled: 1,
      settled_at: "2026-12-31T00:00:00.000Z",
      created_at: "2026-12-30T00:00:00.000Z",
      updated_at: "2026-12-31T00:00:00.000Z",
    });

    expect(mapped).toEqual({
      id: "h-1",
      person: "Sita",
      direction: "lent",
      amount: 0,
      date: "2026-12-30",
      note: "",
      settled: true,
      settledAt: "2026-12-31T00:00:00.000Z",
      createdAt: "2026-12-30T00:00:00.000Z",
      updatedAt: "2026-12-31T00:00:00.000Z",
    });
  });
});

describe("createSqliteHisabRepository", () => {
  it("initializes schema once and performs create, list, settle, and delete", async () => {
    const fake = createFakeDb();
    const repo = createSqliteHisabRepository(fake.db);

    const created = await repo.createEntry({
      person: "  Ram  ",
      direction: "borrowed",
      amount: 450.567,
      date: "2026-12-30",
      note: "  Tea bill  ",
    });

    expect(created.person).toBe("Ram");
    expect(created.direction).toBe("borrowed");
    expect(created.amount).toBe(450.57);
    expect(created.note).toBe("Tea bill");
    expect(created.settled).toBe(false);
    expect(created.settledAt).toBeNull();
    expect(fake.execCalls[0].sql).toContain("CREATE TABLE IF NOT EXISTS hisab_entries");
    expect(fake.execCalls[1].sql).toContain("INSERT INTO hisab_entries");
    expect(fake.execCalls[1].bind?.[6]).toBe(0);
    expect(fake.execCalls[1].bind?.[7]).toBeNull();

    fake.setQueryHandler(async () => [
      {
        id: created.id,
        person: created.person,
        direction: created.direction,
        amount: created.amount,
        date: created.date,
        note: created.note,
        settled: 0,
        settled_at: null,
        created_at: created.createdAt,
        updated_at: created.updatedAt,
      },
    ]);
    const listed = await repo.listEntries();
    expect(listed).toHaveLength(1);
    expect(listed[0].id).toBe(created.id);
    // Schema creation must only run once across subsequent repository calls.
    expect(fake.execCalls.filter((call) => call.sql.includes("CREATE TABLE"))).toHaveLength(1);

    fake.setQueryHandler(async () => [
      {
        id: created.id,
        person: created.person,
        direction: created.direction,
        amount: created.amount,
        date: created.date,
        note: created.note,
        settled: 1,
        settled_at: "2026-12-31T00:00:00.000Z",
        created_at: created.createdAt,
        updated_at: "2026-12-31T00:00:00.000Z",
      },
    ]);
    const settled = await repo.setSettled(created.id, true);
    expect(settled.settled).toBe(true);
    const settleExec = fake.execCalls.at(-1);
    expect(settleExec?.sql).toContain("UPDATE hisab_entries");
    expect(settleExec?.bind?.[0]).toBe(1);
    expect(typeof settleExec?.bind?.[1]).toBe("string");

    fake.setQueryHandler(async () => [
      {
        id: created.id,
        person: created.person,
        direction: created.direction,
        amount: created.amount,
        date: created.date,
        note: created.note,
        settled: 0,
        settled_at: null,
        created_at: created.createdAt,
        updated_at: "2026-12-31T01:00:00.000Z",
      },
    ]);
    const reopened = await repo.setSettled(created.id, false);
    expect(reopened.settled).toBe(false);
    expect(fake.execCalls.at(-1)?.bind?.[0]).toBe(0);
    expect(fake.execCalls.at(-1)?.bind?.[1]).toBeNull();

    await repo.removeEntry(created.id);
    const deleteCall = fake.execCalls.find((call) =>
      call.sql.includes("DELETE FROM hisab_entries"),
    );
    expect(deleteCall?.bind).toEqual([created.id]);
    expect(fake.execCalls.at(-1)?.sql).toContain("INSERT OR REPLACE INTO sync_tombstones");
    expect(fake.execCalls.at(-1)?.bind?.slice(0, 2)).toEqual([
      "hisab_entries",
      JSON.stringify([created.id]),
    ]);
  });

  it("throws when settling a missing entry", async () => {
    const fake = createFakeDb();
    const repo = createSqliteHisabRepository(fake.db);

    await expect(repo.setSettled("missing-id", true)).rejects.toThrow("Hisab entry not found");
  });
});
