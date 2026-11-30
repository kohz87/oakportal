import type { PermissionResource } from "@/lib/permissions/resources";

// read: returns data. write: creates a proposal that a person approves. report: adds a progress note (a task comment).
// act: runs directly with no approval, from a short fixed list, and stays off until an Admin switches it on.
export type McpToolKind = "read" | "write" | "report" | "act";

export interface McpToolDefinition {
  name: string;
  title: string;
  description: string;
  kind: McpToolKind;
  resource: PermissionResource;
}

export interface McpToolState extends McpToolDefinition {
  enabled: boolean;
}
