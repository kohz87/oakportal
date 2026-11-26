import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";

// Agents (Score, MCP) cannot change exchange rates. Rates have no proposal flow yet, so they are refused.
export function assertPersonWrite(ctx: Ctx): void {
  if (ctx.actor === "agent") throw new PermissionError("Agents cannot change exchange rates.");
}
