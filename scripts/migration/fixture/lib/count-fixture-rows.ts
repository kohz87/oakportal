import type { Client } from "pg";

export interface TableCount {
  table: string;
  rows: number;
}

/** Exact row count for every table in the public schema, in name order. */
export async function countFixtureRows(client: Client): Promise<TableCount[]> {
  const names = await client.query<{ table_name: string }>(
    "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE' ORDER BY table_name",
  );
  const counts: TableCount[] = [];
  for (const { table_name } of names.rows) {
    const res = await client.query<{ n: string }>(`SELECT count(*)::text AS n FROM "${table_name}"`);
    counts.push({ table: table_name, rows: Number(res.rows[0].n) });
  }
  return counts;
}
