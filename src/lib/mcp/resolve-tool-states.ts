import type { McpToolDefinition, McpToolState } from "./tool-types";

// Each catalogue tool with its switch. A tool with no saved switch is on, except an act tool, which is off until an Admin switches it on.
export function resolveToolStates(
  catalogue: readonly McpToolDefinition[],
  overrides: ReadonlyMap<string, boolean>,
): McpToolState[] {
  return catalogue.map((tool) => ({ ...tool, enabled: overrides.get(tool.name) ?? tool.kind !== "act" }));
}
