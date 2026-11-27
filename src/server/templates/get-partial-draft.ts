import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

// The unpublished draft of a partial, or null when there is none.
export async function getPartialDraft(ctx: Ctx, partialId: string) {
  await requirePermission(ctx, "partials", "read");
  return getScopedDb(ctx).templatePartialDraft.findFirst({ where: { partialId } });
}
