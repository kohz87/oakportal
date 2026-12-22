import { countNoun } from "@/lib/labels/count-noun";
import type { WorkspaceAutomationCounts } from "./run-workspace-automations";

// The job's one-line result, in plain words.
export function automationsRunDetail(totals: WorkspaceAutomationCounts, workspaces: number): string {
  return (
    "Matched " + countNoun(totals.matched, "event") + ", ran " + countNoun(totals.ran, "step") + ", " + totals.failed + " not finished, " +
    totals.needsAttention + (totals.needsAttention === 1 ? " needs" : " need") + " attention, across " + countNoun(workspaces, "workspace")
  );
}
