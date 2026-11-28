import type { Ctx } from "@/lib/ctx/types";
import { assertNotAgent } from "@/lib/permissions/assert-not-agent";

// Agents (Score, MCP) cannot change exchange rates. Rates have no proposal flow yet, so they are refused.
export function assertPersonWrite(ctx: Ctx): void {
  assertNotAgent(ctx, "Agents cannot change exchange rates.");
}
