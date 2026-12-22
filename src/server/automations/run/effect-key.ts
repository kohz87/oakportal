import { createHash } from "node:crypto";

// The seed for every outside effect of one step: the same run and position always give the same key, whatever the clock or the worker.
export function effectKeyFor(workspaceId: string, runId: string, position: number): string {
  return createHash("sha256").update(workspaceId + ":" + runId + ":" + position).digest("hex");
}
