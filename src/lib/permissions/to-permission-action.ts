import { PermissionAction } from "@/generated/prisma/client";

// Services pass the lower-case contract names; the Prisma enum values are accepted too.
export type PermissionActionInput = "read" | "create" | "update" | "delete" | "approve" | PermissionAction;

const ACTIONS: Record<string, PermissionAction> = {
  read: PermissionAction.READ,
  create: PermissionAction.CREATE,
  update: PermissionAction.UPDATE,
  delete: PermissionAction.DELETE,
  approve: PermissionAction.APPROVE,
  READ: PermissionAction.READ,
  CREATE: PermissionAction.CREATE,
  UPDATE: PermissionAction.UPDATE,
  DELETE: PermissionAction.DELETE,
  APPROVE: PermissionAction.APPROVE,
};

export function toPermissionAction(action: PermissionActionInput): PermissionAction {
  const mapped = Object.hasOwn(ACTIONS, action) ? ACTIONS[action] : undefined;
  if (!mapped) {
    throw new Error("Unknown permission action: " + String(action));
  }
  return mapped;
}
