import type { McpToolKind } from "@/lib/mcp/tool-types";

const KIND_LABEL: Record<McpToolKind, string | null> = {
  read: null,
  write: "Approval",
  report: "Report-back",
  act: "Acts directly",
};

// The pill next to a tool: write tools wait for a person's approval, report tools add a progress note; act tools run with no approval; read tools have none.
export function toolKindLabel(kind: McpToolKind): string | null {
  return KIND_LABEL[kind];
}
