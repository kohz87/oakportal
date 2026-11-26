// Identity admin — raw client sanctioned by CONTRACTS §2
import { PermissionAction } from "@/generated/prisma/client";
import type { PermissionResource } from "@/lib/permissions/resources";

// The matrix columns, in the order the screen shows them.
export const PERMISSION_ACTION_ORDER: readonly PermissionAction[] = [
  PermissionAction.READ,
  PermissionAction.CREATE,
  PermissionAction.UPDATE,
  PermissionAction.DELETE,
  PermissionAction.APPROVE,
];

export type Grant = { resource: PermissionResource; action: PermissionAction };

// A grant as one string, "companies:READ". This is the form the forms post and the diff compares.
export function grantKey(resource: string, action: PermissionAction): string {
  return resource + ":" + action;
}
