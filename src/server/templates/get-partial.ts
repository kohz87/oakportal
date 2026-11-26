import { getScopedDb } from "@/lib/db/scoped";
import type { Ctx } from "@/lib/ctx/types";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";

// One live partial with its editor JSON, or NotFoundError.
export async function getPartial(ctx: Ctx, id: string) {
  await requirePermission(ctx, "partials", "read");
  const row = await getScopedDb(ctx).templatePartial.findFirst({ where: { id, deletedAt: null } });
  if (!row) throw new NotFoundError("Partial not found.");
  return row;
}
