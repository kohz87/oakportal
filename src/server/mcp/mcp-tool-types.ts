import type { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import type { McpToolDefinition } from "@/lib/mcp/tool-types";

// A tool the MCP server can run. run receives arguments already checked against inputShape (see define-mcp-tool.ts).
export interface McpToolHandler extends McpToolDefinition {
  inputShape: z.ZodRawShape;
  run(ctx: Ctx, args: Record<string, unknown>): Promise<unknown>;
}
