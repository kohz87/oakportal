import type { Ctx } from "@/lib/ctx/types";
import type { ActToolName } from "@/lib/mcp/act-tool-names";

// True only for the ctx runMcpTool builds for one act tool: an agent on the MCP channel with a user, carrying that exact
// tool's name. Naming the tool (not just "is an act") keeps one act tool from reaching another tool's service. A system
// ctx never passes, so the strict guards that also refuse system keep refusing it.
export function agentActPasses(ctx: Ctx, toolName: ActToolName): boolean {
  return ctx.actor === "agent" && ctx.channel === "mcp" && ctx.userId !== null && ctx.agentAct === toolName;
}
