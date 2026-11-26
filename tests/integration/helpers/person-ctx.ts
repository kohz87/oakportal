import type { Ctx } from "@/lib/ctx/types";

export function personCtx(userId: string, workspaceId: string, roleId: string): Ctx {
  return { userId, workspaceId, roleId, actor: "person", channel: "portal" };
}
