import type { Client } from "pg";
import { encodeValue } from "./encode-value";

export type Row = Record<string, unknown>;

/**
 * Inserts rows with one parameterised INSERT. Every row must have the same keys,
 * and keys are real column names (camelCase where Oakcloud left them unmapped).
 * Plain objects are sent as JSON for jsonb columns; arrays go to text[] or int[] columns.
 */
export async function insertRows(client: Client, table: string, rows: Row[]): Promise<number> {
  if (rows.length === 0) return 0;
  const columns = Object.keys(rows[0]);
  const key = columns.join("|");
  for (const row of rows) {
    if (Object.keys(row).join("|") !== key) {
      throw new Error(`rows for ${table} must all have the same columns`);
    }
  }
  const params: unknown[] = [];
  const tuples = rows.map((row) => {
    const slots = columns.map((column) => {
      params.push(encodeValue(row[column]));
      return `$${params.length}`;
    });
    return `(${slots.join(", ")})`;
  });
  const names = columns.map((c) => `"${c}"`).join(", ");
  await client.query(`INSERT INTO "${table}" (${names}) VALUES ${tuples.join(", ")}`, params);
  return rows.length;
}
