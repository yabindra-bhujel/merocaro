import { describe, expect, it } from "vitest";

import type { SqlDatabase, SqlParam } from "~/lib/db/database";

import { mapAssetRow, normalizeAssetCategory } from "./asset-schema";
import { createSqliteAssetRepository } from "./sqlite-asset-repository";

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

describe("asset-schema helpers", () => {
  it("normalizes unknown categories and maps database rows safely", () => {
    expect(normalizeAssetCategory("gold")).toBe("gold");
    expect(normalizeAssetCategory("unknown")).toBe("other");

    const mapped = mapAssetRow({
      id: "a-1",
      name: "  Nabil savings  ",
      category: "invalid",
      value: -50,
      date: "2027-01-01",
      note: null as unknown as string,
      created_at: "2027-01-01T00:00:00.000Z",
      updated_at: "2027-01-01T00:00:00.000Z",
    });

    expect(mapped).toEqual({
      id: "a-1",
      kind: "asset",
      name: "Nabil savings",
      category: "other",
      value: 0,
      date: "2027-01-01",
      note: "",
      createdAt: "2027-01-01T00:00:00.000Z",
      updatedAt: "2027-01-01T00:00:00.000Z",
    });
  });
});

describe("createSqliteAssetRepository", () => {
  it("initializes schema once and performs create, list, and delete", async () => {
    const fake = createFakeDb();
    const repo = createSqliteAssetRepository(fake.db);

    const created = await repo.createAsset({
      name: "  Gold tola  ",
      category: "gold",
      value: 125000.567,
      date: "2027-01-01",
      note: "  Family  ",
    });

    expect(created.name).toBe("Gold tola");
    expect(created.category).toBe("gold");
    expect(created.value).toBe(125000.57);
    expect(created.note).toBe("Family");
    expect(fake.execCalls[0].sql).toContain("CREATE TABLE IF NOT EXISTS assets");
    expect(fake.execCalls[1].sql).toContain("INSERT INTO assets");

    fake.setQueryHandler(async () => [
      {
        id: created.id,
        name: created.name,
        category: created.category,
        value: created.value,
        date: created.date,
        note: created.note,
        created_at: created.createdAt,
        updated_at: created.updatedAt,
      },
    ]);
    const listed = await repo.listAssets();
    expect(listed).toHaveLength(1);
    expect(listed[0].id).toBe(created.id);
    expect(fake.execCalls.filter((call) => call.sql.includes("CREATE TABLE"))).toHaveLength(1);

    await repo.removeAsset(created.id);
    const deleteCall = fake.execCalls.find((call) => call.sql.includes("DELETE FROM assets"));
    expect(deleteCall?.bind).toEqual([created.id]);
    expect(fake.execCalls.at(-1)?.sql).toContain("INSERT OR REPLACE INTO sync_tombstones");
    expect(fake.execCalls.at(-1)?.bind?.slice(0, 2)).toEqual([
      "assets",
      JSON.stringify([created.id]),
    ]);
  });
});
