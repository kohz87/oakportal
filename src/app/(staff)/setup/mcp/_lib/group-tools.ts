import type { McpToolState } from "@/lib/mcp/tool-types";
import { RESOURCE_LABELS } from "../../roles/_lib/resource-labels";

export type ToolGroup = { key: string; label: string; tools: McpToolState[] };

// The tools grouped by module (the permission resource they belong to), in catalogue order, as the mockup's tiles.
export function groupTools(tools: readonly McpToolState[]): ToolGroup[] {
  const groups = new Map<string, ToolGroup>();
  for (const tool of tools) {
    const existing = groups.get(tool.resource);
    if (existing) existing.tools.push(tool);
    else groups.set(tool.resource, { key: tool.resource, label: RESOURCE_LABELS[tool.resource], tools: [tool] });
  }
  return [...groups.values()];
}
