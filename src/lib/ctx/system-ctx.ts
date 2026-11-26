import type { Ctx } from "@/lib/ctx/types";

// Ctx for background work the system does on its own (jobs, scheduled tasks).
export function makeSystemCtx(workspaceId: string, actorName: string): Ctx {
  return {
    userId: null,
    workspaceId,
    roleId: null,
    actor: "system",
    channel: "system",
    actorName,
  };
}
