export type SqlParam = string | number | null;

export interface SqlDatabase {
  exec(sql: string, bind?: SqlParam[]): Promise<void>;
  query<T extends Record<string, unknown>>(sql: string, bind?: SqlParam[]): Promise<T[]>;
}

export interface SchemaMigration {
  version: number;
  sql: string;
}

interface UserVersionRow extends Record<string, unknown> {
  user_version: number;
}

/**
 * Memoizes a one-time schema setup promise per repository instance.
 *
 * Resets the cached promise if initialization fails so subsequent calls can
 * retry after transient worker or storage errors.
 */
export function createSchemaInitializer(init: () => Promise<void>): () => Promise<void> {
  let schemaReady: Promise<void> | null = null;

  return function ensureSchema(): Promise<void> {
    if (!schemaReady) {
      schemaReady = init().catch((error) => {
        schemaReady = null;
        throw error;
      });
    }

    return schemaReady;
  };
}

/**
 * Applies pending forward-only SQLite schema migrations tracked via
 * `PRAGMA user_version` so local OPFS databases can evolve safely.
 */
export async function runSchemaMigrations(
  database: SqlDatabase,
  migrations: readonly SchemaMigration[],
): Promise<number> {
  const ordered = [...migrations].sort((a, b) => a.version - b.version);
  for (let i = 0; i < ordered.length; i++) {
    const version = ordered[i].version;
    if (!Number.isInteger(version) || version < 1) {
      throw new Error(`Invalid migration version: ${version}`);
    }
    if (i > 0 && version === ordered[i - 1].version) {
      throw new Error(`Duplicate migration version: ${version}`);
    }
  }

  const rows = await database.query<UserVersionRow>("PRAGMA user_version");
  let currentVersion = Number(rows[0]?.user_version ?? 0);

  for (const migration of ordered) {
    if (migration.version <= currentVersion) {
      continue;
    }

    await database.exec(migration.sql);
    await database.exec(`PRAGMA user_version = ${migration.version}`);
    currentVersion = migration.version;
  }

  return currentVersion;
}
