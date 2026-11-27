import type { Client } from "pg";
import { KNOWN_OAKCLOUD_MIGRATIONS } from "../../migrate/source/backup/known-oakcloud-migrations";

// Applied Prisma migrations, when the fixture has a _prisma_migrations table. The fixture schema is applied as DDL generated
// from Oakcloud's schema, so it has none: it then carries the migrations the column map was generated for.
export async function readFixtureMigrations(client: Client): Promise<string[]> {
  const present = await client.query<{ reg: string | null }>("SELECT to_regclass('public._prisma_migrations')::text AS reg");
  if (present.rows[0]?.reg === null || present.rows[0] === undefined) return [...KNOWN_OAKCLOUD_MIGRATIONS];
  const result = await client.query<{ migration_name: string }>(
    "SELECT migration_name FROM _prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL ORDER BY migration_name",
  );
  return result.rows.map((row) => row.migration_name);
}
