"use client";

import { useState, useTransition } from "react";
import { Pill, TogglePill } from "@/components/ui";
import type { McpToolState } from "@/lib/mcp/tool-types";
import { setToolEnabledAction } from "../actions/set-tool-enabled-action";
import { toolKindLabel } from "../_lib/tool-kind-label";

// One tool's switch: a toggle pill, the tool name, and a pill for write (Approval), report (Report-back) and act (Acts directly)
// tools. An act tool also shows its one-line description, because it runs with no approval. The switch moves at once and goes back if the server refuses the change.
export function ToolToggleRow({ tool }: { tool: McpToolState }) {
  const [enabled, setEnabled] = useState(tool.enabled);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const toggle = (next: boolean) => {
    setEnabled(next);
    setError(null);
    start(async () => {
      const result = await setToolEnabledAction(tool.name, next);
      if (!result.ok) {
        setEnabled(!next);
        setError(result.error ?? "The tool could not be changed.");
      }
    });
  };
  const kind = toolKindLabel(tool.kind);
  return (
    <>
      <TogglePill
        className={pending ? "mcp-tool wait" : "mcp-tool"}
        title={tool.description}
        checked={enabled}
        disabled={pending}
        onChange={toggle}
        label={
          <>
            <code>{tool.name}</code>
            {kind ? <Pill tone={tool.kind === "act" ? "amber" : tool.kind === "write" ? "violet" : "blue"}>{kind}</Pill> : null}
          </>
        }
      />
      {tool.kind === "act" ? <span className="sub">{tool.description}</span> : null}
      {error ? <span role="alert" className="notice">{error}</span> : null}
    </>
  );
}
