import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import type { McpToolHandler } from "./mcp-tool-types";

export type McpDispatch = (tool: McpToolHandler, args: Record<string, unknown>) => Promise<CallToolResult>;

// A fresh server for one request (the MCP endpoint is stateless). Only the tools given are listed and callable.
export function buildMcpServer(tools: readonly McpToolHandler[], dispatch: McpDispatch): McpServer {
  const server = new McpServer({ name: "oakportal", version: "1.0.0" });
  for (const tool of tools) {
    server.registerTool(
      tool.name,
      { title: tool.title, description: tool.description, inputSchema: tool.inputShape },
      (args: Record<string, unknown>) => dispatch(tool, args),
    );
  }
  return server;
}
