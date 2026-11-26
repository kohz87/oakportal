import pg from "pg";
import type { CheckedPgConfig } from "@/lib/db/checked-pg-config";
import { assertSingleSelect } from "./assert-single-select";

// The source is read through one connection and one read-only transaction; it is never written.
export interface SourceConnection {
  query<T extends Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  close(): Promise<void>;
}

// Timestamps without a time zone are UTC in Oakcloud's database; the default parser would read them as local time.
const TIMESTAMP = 1114;
const DATE = 1082;

// Connects with the checked values returned by assertSafeSourceUrl, not with a URL string.
export async function openSourceConnection(config: CheckedPgConfig): Promise<SourceConnection> {
  const client = new pg.Client({
    ...config,
    types: {
      getTypeParser: (oid: number, format?: string) => {
        if (oid === TIMESTAMP) return (value: string) => new Date(value.replace(" ", "T") + "Z");
        if (oid === DATE) return (value: string) => value;
        return pg.types.getTypeParser(oid, format as "text");
      },
    },
  });
  await client.connect();
  await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  await client.query("SET TRANSACTION READ ONLY");
  return {
    async query<T extends Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
      assertSingleSelect(sql);
      // The extended protocol takes exactly one statement, even when there are no parameters.
      const config = { text: sql, values: params, queryMode: "extended" };
      const result = await client.query(config);
      return result.rows as T[];
    },
    async close(): Promise<void> {
      await client.query("ROLLBACK").catch(() => undefined);
      await client.end();
    },
  };
}
