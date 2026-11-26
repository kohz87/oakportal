import type { McpToolKind } from "@/lib/mcp/tool-types";

const KIND_LABEL: Record<McpToolKind, string> = {
  read: "Reads",
  write: "Proposes changes",
  report: "Reports back",
};

// The label next to each tool: what kind of call it is.
export function toolKindLabel(kind: McpToolKind): string {
  return KIND_LABEL[kind];
}
