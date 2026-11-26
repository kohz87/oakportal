import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { uniqueSuffix } from "./unique-suffix";

export function makeRole(workspaceId: string, grants: [string, PermissionAction][] = []) {
  return db.role.create({
    data: {
      workspaceId,
      name: "Role " + uniqueSuffix(),
      description: "Test role",
      permissions: {
        create: grants.map(([resource, action]) => ({ resource, action })),
      },
    },
  });
}
