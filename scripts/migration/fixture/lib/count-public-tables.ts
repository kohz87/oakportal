import type { Client } from "pg";

/** Number of base tables in the public schema of the connected database. */
export async function countPublicTables(client: Client): Promise<number> {
  const res = await client.query<{ n: number }>(
    "SELECT count(*)::int AS n FROM information_schema.tables WHERE table_schema = 'public'",
  );
  return res.rows[0].n;
}
