import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The newest applied Prisma migration, or null when it cannot be read. _prisma_migrations is not a business model;
// the query text is fixed here and takes no input.
export async function readSchemaMigration(ctx: Ctx): Promise<string | null> {
  try {
    const rows = await getScopedDb(ctx).$queryRaw<{ migration_name: string }[]>`
      SELECT migration_name FROM _prisma_migrations
      WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL
      ORDER BY finished_at DESC LIMIT 1`;
    return rows[0]?.migration_name ?? null;
  } catch {
    return null;
  }
}
