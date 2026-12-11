import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

// Whether the workspace holds any ACRA data. Until it does, an empty search or a missing record says nothing about a company.
export async function hasAcraData(ctx: Ctx): Promise<boolean> {
  await requirePermission(ctx, "acra", "read");
  return (await getScopedDb(ctx).acraEntity.findFirst({ select: { uen: true } })) !== null;
}
