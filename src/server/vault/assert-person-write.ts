import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";

// Agents (Score, MCP) cannot change vault documents directly. Their writes would need a proposal, and the vault
// has no proposal flow yet, so they are refused here.
export function assertPersonWrite(ctx: Ctx): void {
  if (ctx.actor === "agent") throw new PermissionError("Agents cannot change vault documents directly.");
}
