export type SqlParam = string | number | null;

export interface SqlDatabase {
  exec(sql: string, bind?: SqlParam[]): Promise<void>;
  query<T extends Record<string, unknown>>(
    sql: string,
    bind?: SqlParam[],
  ): Promise<T[]>;
}

/**
 * Memoizes a one-time schema setup promise per repository instance.
 *
 * Resets the cached promise if initialization fails so subsequent calls can
 * retry after transient worker or storage errors.
 */
export function createSchemaInitializer(
  init: () => Promise<void>,
): () => Promise<void> {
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
