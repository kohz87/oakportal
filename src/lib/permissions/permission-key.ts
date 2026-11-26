import type { PermissionAction } from "@/generated/prisma/client";

export function permissionKey(resource: string, action: PermissionAction): string {
  return resource + ":" + action;
}
