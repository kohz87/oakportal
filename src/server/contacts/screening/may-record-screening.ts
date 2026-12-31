import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { isAdminRole } from "@/server/admin-identity/is-admin-role";

// Whether this person may add screening results and decide on possible matches: a signed-in person with the Admin role, and no agent.
export async function mayRecordScreening(ctx: Ctx): Promise<boolean> {
  if (ctx.actor !== "person" || !ctx.userId || !ctx.roleId || !(await hasPermission(ctx, "contacts", "update"))) return false;
  const role = await getScopedDb(ctx).role.findFirst({ where: { id: ctx.roleId }, select: { name: true, isSystem: true } });
  return role !== null && isAdminRole(role);
}
