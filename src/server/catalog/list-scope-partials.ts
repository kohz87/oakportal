import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

export interface ScopePartial {
  id: string;
  name: string;
  displayName: string | null;
  archived: boolean;
}

// The partials a variant's scope of work can be: every live one, plus any archived one a live variant still points at.
// One call serves the whole catalog page. Needs partials:read.
export async function listScopePartials(ctx: Ctx): Promise<ScopePartial[]> {
  await requirePermission(ctx, "partials", "read");
  const scoped = getScopedDb(ctx);
  const pinned = await scoped.serviceVariant.findMany({
    where: { deletedAt: null, sowPartialId: { not: null } },
    select: { sowPartialId: true },
    distinct: ["sowPartialId"],
  });
  const pinnedIds = pinned.map((row) => row.sowPartialId).filter((id): id is string => id !== null);
  const rows = await scoped.templatePartial.findMany({
    where: { OR: [{ deletedAt: null }, { id: { in: pinnedIds } }] },
    orderBy: { name: "asc" },
    select: { id: true, name: true, displayName: true, deletedAt: true },
  });
  return rows.map((row) => ({ id: row.id, name: row.name, displayName: row.displayName, archived: row.deletedAt !== null }));
}
