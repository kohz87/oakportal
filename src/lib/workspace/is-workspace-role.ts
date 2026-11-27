import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";

// True when roleId is a role of the caller's workspace. Role is an identity table, so this uses the raw client and reads no personal fields.
export async function isWorkspaceRole(ctx: Ctx, roleId: string): Promise<boolean> {
  const row = await db.role.findFirst({ where: { id: roleId, workspaceId: ctx.workspaceId }, select: { id: true } });
  return row !== null;
}
