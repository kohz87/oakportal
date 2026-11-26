import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";

// Agents (Score, MCP) cannot change the chart of accounts. It has no proposal flow yet, so they are refused.
export function assertPersonWrite(ctx: Ctx): void {
  if (ctx.actor === "agent") throw new PermissionError("Agents cannot change the chart of accounts.");
}
