import { describe, expect, it } from "vitest";

import type { SqlDatabase, SqlParam } from "~/lib/db/database";
import { createSqliteBudgetRepository } from "./sqlite-budget-repository";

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

describe("createSqliteBudgetRepository", () => {
  it("creates schema once and performs entry CRUD", async () => {
    const fake = createFakeDb();
    const repo = createSqliteBudgetRepository(fake.db);

    const created = await repo.createEntry({
      date: "2026-12-30",
      title: "Groceries",
      category: "Food",
      amount: 1200,
      note: "Weekly market",
    });

    expect(created.title).toBe("Groceries");
    expect(fake.execCalls[0].sql).toContain("CREATE TABLE IF NOT EXISTS budget_entries");
    expect(fake.execCalls[1].sql).toContain("INSERT INTO budget_entries");

    fake.setQueryHandler(async () => [
      {
        id: created.id,
        date: "2026-12-30",
        title: "Groceries updated",
        category: "Food",
        amount: 1500,
        note: "Market",
        created_at: created.createdAt,
        updated_at: created.updatedAt,
      },
    ]);

    const updated = await repo.updateEntry(created.id, {
      date: "2026-12-30",
      title: "Groceries updated",
      category: "Food",
      amount: 1500,
      note: "Market",
    });
    expect(updated.amount).toBe(1500);

    await repo.removeEntry(created.id);
    expect(fake.execCalls.some((c) => c.sql.includes("DELETE FROM budget_entries"))).toBe(true);
    expect(fake.execCalls.at(-1)?.sql).toContain("INSERT OR REPLACE INTO sync_tombstones");
    expect(fake.execCalls.at(-1)?.bind?.slice(0, 2)).toEqual([
      "budget_entries",
      JSON.stringify([created.id]),
    ]);
  });

  it("loads, upserts, and deletes monthly budget limits", async () => {
    const fake = createFakeDb();
    fake.setQueryHandler(async () => [{ period_key: "bs-2083-09", amount: 50000 }]);
    const repo = createSqliteBudgetRepository(fake.db);

    const limits = await repo.listBudgetLimits();
    expect(limits).toEqual({ "bs-2083-09": 50000 });

    await repo.setBudgetLimit("bs-2083-09", 60000);
    expect(fake.execCalls.some((c) => c.sql.includes("ON CONFLICT(period_key) DO UPDATE"))).toBe(
      true,
    );
    expect(fake.execCalls.at(-1)?.sql).toContain("DELETE FROM sync_tombstones");

    await repo.setBudgetLimit("bs-2083-09", null);
    expect(fake.execCalls.some((c) => c.sql.includes("DELETE FROM budget_limits"))).toBe(true);
    expect(fake.execCalls.at(-1)?.sql).toContain("INSERT OR REPLACE INTO sync_tombstones");
    expect(fake.execCalls.at(-1)?.bind?.slice(0, 2)).toEqual([
      "budget_limits",
      JSON.stringify(["bs-2083-09"]),
    ]);
  });

  it("normalizes empty categories and invalid/negative amounts", async () => {
    const fake = createFakeDb();
    const repo = createSqliteBudgetRepository(fake.db);

    const created = await repo.createEntry({
      date: "2026-12-30",
      title: "Misc",
      category: "   ",
      amount: -250,
      note: "",
    });
    expect(created.category).toBe("Other");
    expect(created.amount).toBe(0);

    const rounded = await repo.createEntry({
      date: "2026-12-30",
      title: "Tea",
      category: "Food",
      amount: 12.345,
      note: "",
    });
    expect(rounded.amount).toBe(12.35);

    const nanAmount = await repo.createEntry({
      date: "2026-12-30",
      title: "Bad",
      category: "Food",
      amount: Number.NaN,
      note: "",
    });
    expect(nanAmount.amount).toBe(0);
  });
});
