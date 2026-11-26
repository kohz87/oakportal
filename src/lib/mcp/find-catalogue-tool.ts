import { MCP_TOOL_CATALOGUE } from "./tool-catalogue";
import type { McpToolDefinition } from "./tool-types";

// The catalogue entry for a tool name, or undefined for a name that is not a tool.
export function findCatalogueTool(name: string): McpToolDefinition | undefined {
  return MCP_TOOL_CATALOGUE.find((tool) => tool.name === name);
}
