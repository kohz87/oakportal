import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

// How many failed sign-in attempts the workspace's audit log holds since a moment (recordSignInFailure writes them).
export async function countFailedSignIns(ctx: Ctx, since: Date): Promise<number> {
  await requirePermission(ctx, "audit", "read");
  return getScopedDb(ctx).auditLog.count({ where: { action: "SIGN_IN_FAILED", at: { gte: since } } });
}
