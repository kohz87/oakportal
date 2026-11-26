import type { Ctx } from "@/lib/ctx/types";
import { setSystemGrants } from "./system-grant-store";

// Ctx for background work the system does on its own (jobs, scheduled tasks, the seed). A system ctx has no
// role; it can do only what the grants name, as "resource:action" keys ("deadlines:create"). The default is no
// grants at all. The grants live in a private store keyed by this exact object, so they cannot be set on the
// ctx afterwards and a spread copy of it has none.
export function makeSystemCtx(workspaceId: string, actorName: string, grants: readonly string[] = []): Ctx {
  const ctx: Ctx = {
    userId: null,
    workspaceId,
    roleId: null,
    actor: "system",
    channel: "system",
    actorName,
  };
  setSystemGrants(ctx, new Set(grants));
  return ctx;
}
