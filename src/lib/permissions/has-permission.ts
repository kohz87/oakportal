import type { Ctx } from "@/lib/ctx/types";
import type { PermissionResource } from "./resources";
import { loadRolePermissions } from "./load-role-permissions";
import { permissionKey } from "./permission-key";
import { toPermissionAction, type PermissionActionInput } from "./to-permission-action";

export async function hasPermission(
  ctx: Ctx,
  resource: PermissionResource,
  action: PermissionActionInput,
): Promise<boolean> {
  // A ctx with roleId null has no permissions (see load-role-permissions.ts).
  if (ctx.roleId === null) return false;
  const granted = await loadRolePermissions(ctx);
  return granted.has(permissionKey(resource, toPermissionAction(action)));
}
