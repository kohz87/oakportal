import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { ACRA_ROW_SELECT } from "./acra-row-select";

// One ACRA record by UEN (the Add as prospect dialog opens on it whichever page it was on), or null.
export async function getAcraEntity(ctx: Ctx, uen: string) {
  await requirePermission(ctx, "acra", "read");
  return getScopedDb(ctx).acraEntity.findFirst({ where: { uen: uen.trim().toUpperCase() }, select: ACRA_ROW_SELECT });
}
