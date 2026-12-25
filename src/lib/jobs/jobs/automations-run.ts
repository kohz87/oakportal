import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { listActiveWorkspaceIds } from "@/lib/workspace/list-active-workspace-ids";
import { RUN_BUDGET_MS } from "@/server/automations/run/automation-run-constants";
import { automationsRunDetail } from "@/server/automations/run/automations-run-detail";
import { runWorkspaceAutomations } from "@/server/automations/run/run-workspace-automations";
import type { JobContext } from "../types";
import { workspaceJobResult } from "../workspace-job-result";

// Matches new automation events to their runs and runs the due steps, every minute, one workspace at a time. Staff-only (the scheduler runs on the
// staff surface). Idempotent: a claimed event or step is taken with a lease, and every write is conditional on the claim. One workspace failing is logged and does not stop the rest.
export async function automationsRunJob(jobCtx: JobContext): Promise<string> {
  const deadline = Date.now() + RUN_BUDGET_MS;
  const workspaceIds = await listActiveWorkspaceIds();
  const totals = { matched: 0, ran: 0, failed: 0, needsAttention: 0 };
  let failedWorkspaces = 0;
  for (const workspaceId of workspaceIds) {
    try {
      const counts = await runWorkspaceAutomations(makeSystemCtx(workspaceId, "Automations", []), new Date(), deadline);
      totals.matched += counts.matched;
      totals.ran += counts.ran;
      totals.failed += counts.failed;
      totals.needsAttention += counts.needsAttention;
    } catch (err) {
      failedWorkspaces++;
      jobCtx.log.warn("Automations run failed for workspace", { workspaceId, error: err instanceof Error ? err.name : "error" });
    }
  }
  return workspaceJobResult(automationsRunDetail(totals, workspaceIds.length), workspaceIds.length - failedWorkspaces, failedWorkspaces);
}
