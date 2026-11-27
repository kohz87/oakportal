import { StatRow } from "@/components/ui";
import type { McpToolState } from "@/lib/mcp/tool-types";
import { groupTools } from "../_lib/group-tools";
import { ToolGroupTile } from "./ToolGroupTile";

// Every catalogue tool with its switch, grouped by module in tiles (a grid of 300px columns).
export function ToolToggleList({ tools }: { tools: readonly McpToolState[] }) {
  return (
    <StatRow min={300} className="mcp-tiles">
      {groupTools(tools).map((group) => (
        <ToolGroupTile key={group.key} group={group} />
      ))}
    </StatRow>
  );
}
