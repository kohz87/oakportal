import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";

// Workspace settings change only for a signed-in person; agents, client links and system work are refused.
export function requirePersonActor(ctx: Ctx): void {
  if (ctx.actor !== "person" || ctx.userId === null) {
    throw new PermissionError("Only a signed-in person can change the workspace settings.");
  }
}
