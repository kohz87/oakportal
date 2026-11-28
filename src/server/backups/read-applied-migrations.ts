import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The names of every Prisma migration this database has applied (finished, not rolled back). The query text is fixed and takes no input.
export async function readAppliedMigrations(ctx: Ctx): Promise<string[]> {
  try {
    const rows = await getScopedDb(ctx).$queryRaw<{ migration_name: string }[]>`
      SELECT migration_name FROM _prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL`;
    return rows.map((row) => row.migration_name);
  } catch {
    return [];
  }
}
