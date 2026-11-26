import type { Ctx } from "@/lib/ctx/types";

// Ctx for a public client page opened from a link token.
export function makeClientLinkCtx(workspaceId: string, actorName: string, linkId: string): Ctx {
  return {
    userId: null,
    workspaceId,
    roleId: null,
    actor: "person",
    channel: "client-link",
    actorName,
    linkId,
  };
}
