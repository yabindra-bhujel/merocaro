import { describe, expect, it } from "vitest";

import type { SqlDatabase, SqlParam } from "~/lib/db/database";

import { createSqliteInvoiceRepository } from "./sqlite-invoice-repository";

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

describe("createSqliteInvoiceRepository", () => {
  it("creates, deletes, and records a sync tombstone on remove", async () => {
    const fake = createFakeDb();
    const repo = createSqliteInvoiceRepository(fake.db);

    const created = await repo.create({
      type: "invoice",
      docNumber: "INV-8384-001",
    });

    expect(fake.execCalls[0].sql).toContain("CREATE TABLE IF NOT EXISTS business_documents");
    expect(fake.execCalls[1].sql).toContain("INSERT INTO business_documents");

    await repo.remove(created.id);

    const deleteCall = fake.execCalls.find((call) =>
      call.sql.includes("DELETE FROM business_documents"),
    );
    expect(deleteCall?.bind).toEqual([created.id]);
    expect(fake.execCalls.at(-1)?.sql).toContain("INSERT OR REPLACE INTO sync_tombstones");
    expect(fake.execCalls.at(-1)?.bind?.slice(0, 2)).toEqual([
      "business_documents",
      JSON.stringify([created.id]),
    ]);
  });
});
