"use client";

import { useState, useTransition } from "react";
import { Pill } from "@/components/ui";
import type { McpToolState } from "@/lib/mcp/tool-types";
import { setToolEnabledAction } from "../actions/set-tool-enabled-action";
import { toolKindLabel } from "../_lib/tool-kind-label";

// One tool's switch. The switch moves at once and goes back if the server refuses the change.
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
  const tone = tool.kind === "write" ? "violet" : tool.kind === "report" ? "blue" : "grey";
  return (
    <label className="li" style={{ cursor: pending ? "wait" : "pointer" }}>
      <input type="checkbox" checked={enabled} disabled={pending} onChange={(event) => toggle(event.target.checked)} />
      <span className="a">
        <code>{tool.name}</code>
        <span>{tool.description}</span>
      </span>
      <Pill tone={tone}>{toolKindLabel(tool.kind)}</Pill>
      {error ? <span role="alert" className="notice">{error}</span> : null}
    </label>
  );
}
