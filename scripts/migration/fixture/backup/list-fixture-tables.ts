import type { Client } from "pg";
import { EXCLUDED_TABLES } from "../../migrate/source/backup/excluded-tables";

export interface FixtureTable {
  name: string;
  columns: string[];
}

// Public base tables of oakcloud_fixture, in table order, with their columns in ordinal order.
export async function listFixtureTables(client: Client): Promise<FixtureTable[]> {
  const result = await client.query<{ table_name: string; column_name: string }>(
    "SELECT c.table_name, c.column_name FROM information_schema.columns c " +
      "JOIN information_schema.tables t ON t.table_schema = c.table_schema AND t.table_name = c.table_name " +
      "WHERE c.table_schema = 'public' AND t.table_type = 'BASE TABLE' ORDER BY c.table_name, c.ordinal_position",
  );
  const tables = new Map<string, string[]>();
  for (const row of result.rows) {
    if (EXCLUDED_TABLES.has(row.table_name)) continue;
    tables.set(row.table_name, [...(tables.get(row.table_name) ?? []), row.column_name]);
  }
  return [...tables].map(([name, columns]) => ({ name, columns }));
}
