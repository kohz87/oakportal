import type { Ctx } from "@/lib/ctx/types";
import { systemGrantsOf } from "@/lib/ctx/system-grants-of";
import type { PermissionResource } from "./resources";
import { loadRolePermissions } from "./load-role-permissions";
import { permissionKey } from "./permission-key";
import { toPermissionAction, type PermissionActionInput } from "./to-permission-action";

export async function hasPermission(
  ctx: Ctx,
  resource: PermissionResource,
  action: PermissionActionInput,
): Promise<boolean> {
  const key = permissionKey(resource, toPermissionAction(action));
  // A ctx with no role (system work, client links) has only the grants given to makeSystemCtx ("resource:action", lower case); none by default.
  if (ctx.roleId === null) return systemGrantsOf(ctx).has(resource + ":" + key.split(":")[1]!.toLowerCase());
  const granted = await loadRolePermissions(ctx);
  return granted.has(key);
}
