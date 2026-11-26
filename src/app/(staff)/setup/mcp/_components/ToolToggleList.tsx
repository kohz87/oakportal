import type { McpToolState } from "@/lib/mcp/tool-types";
import { ToolToggleRow } from "./ToolToggleRow";

// Every catalogue tool with its switch, in catalogue order.
export function ToolToggleList({ tools }: { tools: readonly McpToolState[] }) {
  return (
    <div className="list">
      {tools.map((tool) => (
        <ToolToggleRow key={tool.name} tool={tool} />
      ))}
    </div>
  );
}
