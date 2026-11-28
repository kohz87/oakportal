// Identity admin — raw client sanctioned by CONTRACTS section 2 and eslint.config.mjs
import type { PermissionAction } from "@/generated/prisma/client";
import { PERMISSION_RESOURCES, type PermissionResource } from "@/lib/permissions/resources";
import { PERMISSION_ACTION_ORDER, grantKey } from "./grant-keys";

export type MatrixRow = { resource: PermissionResource; grants: Record<PermissionAction, boolean> };

// One row per resource, one flag per action. Pure, so the screen and the service share it.
export function buildPermissionMatrix(granted: ReadonlySet<string>): MatrixRow[] {
  return PERMISSION_RESOURCES.map((resource) => {
    const grants = {} as Record<PermissionAction, boolean>;
    for (const action of PERMISSION_ACTION_ORDER) grants[action] = granted.has(grantKey(resource, action));
    return { resource, grants };
  });
}
