import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// Each live account mapped to its parent, for the cycle check.
export async function loadParentMap(ctx: Ctx): Promise<Map<string, string | null>> {
  const rows = await getScopedDb(ctx).chartOfAccount.findMany({
    where: { deletedAt: null },
    select: { id: true, parentId: true },
  });
  return new Map(rows.map((row) => [row.id, row.parentId]));
}
