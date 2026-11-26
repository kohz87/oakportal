import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { McpToolHandler } from "./mcp-tool-types";

export type McpCallOutcome = "ok" | "error" | "refused";

// Every tool call leaves an audit row on the MCP channel. Only the tool name and the outcome are stored, never the arguments.
export async function writeMcpCallAudit(ctx: Ctx, tool: McpToolHandler, outcome: McpCallOutcome): Promise<void> {
  const name = ctx.actorName ?? "Agent";
  await getScopedDb(ctx).$transaction((tx) =>
    writeAudit(tx, ctx, {
      action: "MCP_TOOL_CALLED",
      resource: tool.resource,
      summary: name + " ran " + tool.name + ": " + outcome,
      actorName: name,
      after: { tool: tool.name, outcome },
    }),
  );
}
