import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import type { Ctx } from "@/lib/ctx/types";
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
}

// Runs one tool call. The switch is read now (it may have changed since tools/list), the token's scope is checked, and
// the call is audited whatever its outcome.
export async function runMcpTool({ ctx, tool, args, scopes }: RunMcpToolInput): Promise<CallToolResult> {
  const enabled = await enabledToolNames(ctx);
  if (!scopes.includes(tool.name) || !enabled.includes(tool.name)) {
    await writeMcpCallAudit(ctx, tool, "refused");
    return toolErrorResult("This tool is switched off or not allowed for this token.");
  }
  try {
    const value = await tool.run(ctx, args);
    await writeMcpCallAudit(ctx, tool, "ok");
    return toolTextResult(value);
  } catch (err) {
    await writeMcpCallAudit(ctx, tool, "error");
    return toolErrorResult(errorMessageForAgent(err));
  }
}
