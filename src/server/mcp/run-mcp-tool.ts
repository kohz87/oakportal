import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import type { Ctx } from "@/lib/ctx/types";
import { runAct } from "./act/run-act";
import { enabledToolNames } from "./enabled-tool-names";
import { errorMessageForAgent } from "./error-message-for-agent";
import type { McpToolHandler } from "./mcp-tool-types";
import { toolErrorResult } from "./tool-error-result";
import { toolTextResult } from "./tool-text-result";
import { writeMcpCallAudit } from "./write-mcp-call-audit";

export interface RunMcpToolInput {
  ctx: Ctx;
  tool: McpToolHandler;
  args: Record<string, unknown>;
  scopes: readonly string[];
  tokenId: string;
}

// Runs one tool call. The switch is read now (it may have changed since tools/list), the token's scope is checked, and
// the call is audited whatever its outcome. Only a kind "act" tool gets agentAct on its ctx (the one narrow pass the person-only
// guards recognise), and an act call with an idempotencyKey runs at most once per token, tool and key. The call audit keeps the original ctx.
export async function runMcpTool({ ctx, tool, args, scopes, tokenId }: RunMcpToolInput): Promise<CallToolResult> {
  const enabled = await enabledToolNames(ctx);
  if (!scopes.includes(tool.name) || !enabled.includes(tool.name)) {
    await writeMcpCallAudit(ctx, tool, "refused");
    return toolErrorResult("This tool is switched off or not allowed for this token.");
  }
  try {
    const value = tool.kind === "act" ? await runAct(ctx, tool, args, tokenId) : await tool.run(ctx, args);
    await writeMcpCallAudit(ctx, tool, "ok");
    return toolTextResult(value);
  } catch (err) {
    await writeMcpCallAudit(ctx, tool, "error");
    return toolErrorResult(errorMessageForAgent(err));
  }
}
