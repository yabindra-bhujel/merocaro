import { describe, expect, it } from "vitest";

import type { SqlDatabase, SqlParam } from "~/lib/db/database";
import { clampDayOfMonth, mapRecurringRow } from "./recurring-schema";
import { createSqliteRecurringRepository } from "./sqlite-recurring-repository";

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

describe("recurring-schema helpers", () => {
  it("clamps dayOfMonth to 1–32 and falls back to 1 for non-finite values", () => {
    expect(clampDayOfMonth(Number.NaN)).toBe(1);
    expect(clampDayOfMonth(Number.POSITIVE_INFINITY)).toBe(1);
    expect(clampDayOfMonth(0)).toBe(1);
    expect(clampDayOfMonth(-5)).toBe(1);
    expect(clampDayOfMonth(15.9)).toBe(15);
    expect(clampDayOfMonth(40)).toBe(32);
  });

  it("maps recurring rows with defaults and normalized fields", () => {
    const mapped = mapRecurringRow({
      id: "r-1",
      title: "Internet",
      category: "   ",
      amount: -100,
      day_of_month: 99,
      active: 0,
      note: null as unknown as string,
      created_at: "2026-12-01T00:00:00.000Z",
      updated_at: "2026-12-01T00:00:00.000Z",
    });

    expect(mapped).toEqual({
      id: "r-1",
      title: "Internet",
      category: "Bills",
      amount: 0,
      dayOfMonth: 32,
      active: false,
      note: "",
      createdAt: "2026-12-01T00:00:00.000Z",
      updatedAt: "2026-12-01T00:00:00.000Z",
    });
  });
});

describe("createSqliteRecurringRepository", () => {
  it("initializes schema once and supports CRUD plus applied-log tracking", async () => {
    const fake = createFakeDb();
    const repo = createSqliteRecurringRepository(fake.db);

    const created = await repo.createItem({
      title: "  WorldLink  ",
      category: "  ",
      amount: 1450.339,
      dayOfMonth: 35,
      note: "  200 Mbps  ",
    });

    expect(created.title).toBe("WorldLink");
    expect(created.category).toBe("Bills");
    expect(created.amount).toBe(1450.34);
    expect(created.dayOfMonth).toBe(32);
    expect(created.active).toBe(true);
    expect(created.note).toBe("200 Mbps");
    expect(fake.execCalls[0].sql).toContain("CREATE TABLE IF NOT EXISTS budget_recurring_items");
    expect(fake.execCalls[0].sql).toContain("CREATE TABLE IF NOT EXISTS budget_recurring_logs");
    expect(fake.execCalls[1].sql).toContain("INSERT INTO budget_recurring_items");
    expect(fake.execCalls[1].bind?.[5]).toBe(1);

    fake.setQueryHandler(async () => [
      {
        id: created.id,
        title: created.title,
        category: created.category,
        amount: created.amount,
        day_of_month: created.dayOfMonth,
        active: 0,
        note: created.note,
        created_at: created.createdAt,
        updated_at: "2026-12-31T00:00:00.000Z",
      },
    ]);
    const paused = await repo.setActive(created.id, false);
    expect(paused.active).toBe(false);
    expect(fake.execCalls.at(-1)?.sql).toContain("UPDATE budget_recurring_items");
    expect(fake.execCalls.at(-1)?.bind?.[0]).toBe(0);

    const listed = await repo.listItems();
    expect(listed).toHaveLength(1);
    expect(listed[0].active).toBe(false);

    await repo.markApplied(created.id, "bs-2083-09");
    const markCall = fake.execCalls.find((call) =>
      call.sql.includes("INSERT OR IGNORE INTO budget_recurring_logs"),
    );
    expect(markCall?.bind?.slice(0, 2)).toEqual([created.id, "bs-2083-09"]);
    expect(fake.execCalls.at(-1)?.sql).toContain("DELETE FROM sync_tombstones");

    fake.setQueryHandler(async () => [{ recurring_id: created.id }]);
    const appliedIds = await repo.listAppliedIds("bs-2083-09");
    expect(appliedIds).toEqual([created.id]);
    expect(fake.queryCalls.at(-1)?.bind).toEqual(["bs-2083-09"]);

    fake.setQueryHandler(async () => [{ period_key: "bs-2083-09" }]);
    await repo.removeItem(created.id);
    const deleteItemCall = fake.execCalls.find((call) =>
      call.sql.includes("DELETE FROM budget_recurring_items"),
    );
    const deleteLogsCall = fake.execCalls.find((call) =>
      call.sql.includes("DELETE FROM budget_recurring_logs"),
    );
    expect(deleteItemCall?.bind).toEqual([created.id]);
    expect(deleteLogsCall?.bind).toEqual([created.id]);

    const tombstoneInserts = fake.execCalls.filter((call) =>
      call.sql.includes("INSERT OR REPLACE INTO sync_tombstones"),
    );
    expect(tombstoneInserts.map((c) => c.bind?.slice(0, 2))).toEqual([
      ["budget_recurring_items", JSON.stringify([created.id])],
      ["budget_recurring_logs", JSON.stringify([created.id, "bs-2083-09"])],
    ]);

    expect(
      fake.execCalls.filter((call) =>
        call.sql.includes("CREATE TABLE IF NOT EXISTS budget_recurring_items"),
      ),
    ).toHaveLength(1);
  });

  it("throws when toggling active status for a missing item", async () => {
    const fake = createFakeDb();
    const repo = createSqliteRecurringRepository(fake.db);

    await expect(repo.setActive("missing-id", false)).rejects.toThrow("Recurring item not found");
  });
});
