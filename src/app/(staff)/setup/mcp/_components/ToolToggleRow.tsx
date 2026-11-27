"use client";

import { useState, useTransition } from "react";
import { Pill } from "@/components/ui";
import type { McpToolState } from "@/lib/mcp/tool-types";
import { setToolEnabledAction } from "../actions/set-tool-enabled-action";
import { toolKindLabel } from "../_lib/tool-kind-label";

// One tool's switch: a checkbox, the tool name, and a pill for write (Approval) and report (Report-back) tools. The
// switch moves at once and goes back if the server refuses the change.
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
      <label className={pending ? "mcp-tool wait" : "mcp-tool"} title={tool.description}>
        <input type="checkbox" checked={enabled} disabled={pending} onChange={(event) => toggle(event.target.checked)} />
        <code>{tool.name}</code>
        {kind ? <Pill tone={tool.kind === "write" ? "violet" : "blue"}>{kind}</Pill> : null}
      </label>
      {error ? <span role="alert" className="notice">{error}</span> : null}
    </>
  );
}
