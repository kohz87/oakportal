import type { ToolGroup } from "../_lib/group-tools";
import { ToolToggleRow } from "./ToolToggleRow";

// One module's tools in a bordered tile: its name in bold, then one switch row per tool.
export function ToolGroupTile({ group }: { group: ToolGroup }) {
  return (
    <div className="li boxed mcp-tile">
      <b>{group.label}</b>
      {group.tools.map((tool) => (
        <ToolToggleRow key={tool.name} tool={tool} />
      ))}
    </div>
  );
}
