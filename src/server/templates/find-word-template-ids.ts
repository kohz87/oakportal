import { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The ids, among the given templates (or all live ones), that came from Oakcloud as a Word file: their editor JSON holds an
// "oakDoc" record. The database checks that one key, so the editor JSON of every template is never loaded.
export async function findWordTemplateIds(ctx: Ctx, ids?: readonly string[]): Promise<Set<string>> {
  const rows = await getScopedDb(ctx).documentTemplate.findMany({
    where: {
      deletedAt: null,
      ...(ids ? { id: { in: [...ids] } } : {}),
      contentJson: { path: ["oakDoc"], not: Prisma.AnyNull },
    },
    select: { id: true },
  });
  return new Set(rows.map((row) => row.id));
}
