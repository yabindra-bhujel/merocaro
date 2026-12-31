import { describe, expect, it } from "vitest";

import { runSchemaMigrations, type SqlDatabase } from "./database";

function createVersionedFakeDb(initialVersion: number) {
  let version = initialVersion;
  const execCalls: string[] = [];

  const db: SqlDatabase = {
    async exec(sql) {
      execCalls.push(sql);
      const match = /^PRAGMA user_version = (\d+)$/.exec(sql.trim());
      if (match) {
        version = Number(match[1]);
      }
    },
    query: (async () => [{ user_version: version }]) as unknown as SqlDatabase["query"],
  };

  return {
    db,
    execCalls,
    getVersion: () => version,
  };
}

describe("runSchemaMigrations", () => {
  it("applies only pending migrations in ascending order and updates user_version", async () => {
    const fake = createVersionedFakeDb(1);

    const finalVersion = await runSchemaMigrations(fake.db, [
      { version: 3, sql: "ALTER TABLE items ADD COLUMN tag TEXT;" },
      { version: 1, sql: "CREATE TABLE items (id TEXT PRIMARY KEY);" },
      { version: 2, sql: "ALTER TABLE items ADD COLUMN note TEXT;" },
    ]);

    expect(finalVersion).toBe(3);
    expect(fake.getVersion()).toBe(3);
    expect(fake.execCalls).toEqual([
      "ALTER TABLE items ADD COLUMN note TEXT;",
      "PRAGMA user_version = 2",
      "ALTER TABLE items ADD COLUMN tag TEXT;",
      "PRAGMA user_version = 3",
    ]);
  });

  it("is a no-op when the database is already at or ahead of the latest version", async () => {
    const fake = createVersionedFakeDb(2);

    const finalVersion = await runSchemaMigrations(fake.db, [
      { version: 1, sql: "SELECT 1;" },
      { version: 2, sql: "SELECT 2;" },
    ]);

    expect(finalVersion).toBe(2);
    expect(fake.execCalls).toEqual([]);
  });

  it("rejects invalid or duplicate migration versions", async () => {
    const fake = createVersionedFakeDb(0);

    await expect(runSchemaMigrations(fake.db, [{ version: 0, sql: "SELECT 1;" }])).rejects.toThrow(
      "Invalid migration version: 0",
    );

    await expect(
      runSchemaMigrations(fake.db, [
        { version: 1, sql: "SELECT 1;" },
        { version: 1, sql: "SELECT 2;" },
      ]),
    ).rejects.toThrow("Duplicate migration version: 1");
  });
});
