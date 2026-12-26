import { db } from "../../../src/lib/db/client";

// Every table of the database that a whole copy has the data of, an empty one too.
export async function listTables(): Promise<string[]> {
  const rows = await db.$queryRaw<{ name: string }[]>`SELECT "tablename"::text AS "name" FROM pg_tables WHERE "schemaname" = 'public' ORDER BY 1`;
  return rows.map((row) => row.name);
}
