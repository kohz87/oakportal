import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

// Forms that are still drafts (not published, archived or deleted). Feeds the Forms tab badge: the link checker
// behind the mockup's "forms with warnings" is not built, so unfinished forms are what asks for attention.
export async function countDraftForms(ctx: Ctx): Promise<number> {
  await requirePermission(ctx, "forms", "read");
  return getScopedDb(ctx).form.count({ where: { deletedAt: null, status: "DRAFT" } });
}
