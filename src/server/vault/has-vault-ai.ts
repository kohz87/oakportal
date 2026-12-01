import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

// True when the workspace has an enabled default AI connector. It only checks that the connector exists: the settings are
// never decrypted on a page load. Any failure reads as "no connector", so a page never fails because of this check.
export async function hasVaultAi(ctx: Ctx): Promise<boolean> {
  try {
    await requirePermission(ctx, "vault", "read");
    const connector = await getScopedDb(ctx).connector.findFirst({ where: { type: "AI", isDefault: true, status: "ENABLED" }, select: { id: true } });
    return connector !== null;
  } catch {
    return false;
  }
}
