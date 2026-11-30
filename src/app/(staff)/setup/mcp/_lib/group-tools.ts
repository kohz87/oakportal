import type { McpToolKind, McpToolState } from "@/lib/mcp/tool-types";

export type ToolGroup = { key: McpToolKind; label: string; tools: McpToolState[] };

// Grouped by what a call does, not by module: a person deciding what to switch on needs to see which tools run with no
// approval ("Acts directly") apart from the ones that only propose. Order is the risk ladder, safest first.
const KIND_GROUPS: readonly { key: McpToolKind; label: string }[] = [
  { key: "read", label: "Read" },
  { key: "write", label: "Proposes" },
  { key: "report", label: "Reports" },
  { key: "act", label: "Acts directly" },
];

// Catalogue order is kept inside each group; a kind with no tools gets no tile.
export function groupTools(tools: readonly McpToolState[]): ToolGroup[] {
  return KIND_GROUPS.map((group) => ({ ...group, tools: tools.filter((tool) => tool.kind === group.key) })).filter(
    (group) => group.tools.length > 0,
  );
}
