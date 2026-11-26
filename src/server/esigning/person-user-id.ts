import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";

// Writes that change envelopes need a signed-in person. Agents (Score, MCP) are refused outright in this phase.
export function personUserId(ctx: Ctx, action: string): string {
  if (ctx.actor === "agent") throw new PermissionError("Agents cannot " + action + ". A person has to do this.");
  if (ctx.userId === null) throw new PermissionError("Sign in to " + action + ".");
  return ctx.userId;
}
