import { db } from "@/lib/db/client";

export function makeMembership(userId: string, workspaceId: string, roleId: string) {
  return db.membership.create({ data: { userId, workspaceId, roleId } });
}
