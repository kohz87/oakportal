import type { Ctx } from "@/lib/ctx/types";
import type { ActToolName } from "@/lib/mcp/act-tool-names";
import { agentActPasses } from "./agent-act-passes";
import { assertNotAgent } from "./assert-not-agent";

// assertNotAgent with one narrow pass: the agent ctx of the named act tool. Everyone else meets the unchanged guard.
export function assertPersonOrAgentAct(ctx: Ctx, toolName: ActToolName, message: string): void {
  if (agentActPasses(ctx, toolName)) return;
  assertNotAgent(ctx, message);
}
