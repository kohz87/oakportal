import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

// Every live template, whatever the list is searched or filtered by. The templates page subtitle counts these, not the search results.
export async function countTemplates(ctx: Ctx): Promise<number> {
  await requirePermission(ctx, "templates", "read");
  return getScopedDb(ctx).documentTemplate.count({ where: { deletedAt: null } });
}
