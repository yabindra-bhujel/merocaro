export type SqlParam = string | number | null;

export interface SqlDatabase {
  exec(sql: string, bind?: SqlParam[]): Promise<void>;
  query<T extends Record<string, unknown>>(
    sql: string,
    bind?: SqlParam[],
  ): Promise<T[]>;
}
