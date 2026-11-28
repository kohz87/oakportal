import type { Ctx } from "@/lib/ctx/types";
import { assertNotAgent } from "@/lib/permissions/assert-not-agent";

// Agents (Score, MCP) cannot change vault documents directly. Their writes would need a proposal, and the vault
// has no proposal flow yet, so they are refused here.
export function assertPersonWrite(ctx: Ctx): void {
  assertNotAgent(ctx, "Agents cannot change vault documents directly.");
}
