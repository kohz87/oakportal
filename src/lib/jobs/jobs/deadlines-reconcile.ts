import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { listActiveWorkspaceIds } from "@/lib/workspace/list-active-workspace-ids";
import { reconcileWorkspaceDeadlines } from "@/server/client-services/reconcile-workspace-deadlines";
import { DEADLINE_RECONCILE_GRANTS } from "@/server/client-services/deadline-reconcile-grants";
import { jobResult } from "../job-result";
import type { JobContext } from "../types";

// Re-plans every active client service in every active workspace, so deadlines stay extended 18 months ahead and
// follow changes to year ends, rules and the calendar. One failing service does not stop the run.
// Idempotent: a second run on unchanged data changes nothing.
export async function deadlinesReconcileJob(jobCtx: JobContext): Promise<string> {
  const workspaceIds = await listActiveWorkspaceIds();
  const sum = { services: 0, created: 0, redated: 0, cancelled: 0, rulesAttached: 0, linked: 0, failed: 0 };
  // Services reconciled, and workspaces that had none to do.
  let good = 0;
  for (const workspaceId of workspaceIds) {
    try {
      const totals = await reconcileWorkspaceDeadlines(makeSystemCtx(workspaceId, "Deadline reconcile", DEADLINE_RECONCILE_GRANTS));
      sum.services += totals.services;
      sum.created += totals.created;
      sum.redated += totals.redated;
      sum.cancelled += totals.cancelled;
      sum.rulesAttached += totals.rulesAttached;
      sum.linked += totals.linked;
      sum.failed += totals.failures.length;
      good += totals.services === 0 && totals.failures.length === 0 ? 1 : totals.services - totals.failures.length;
      for (const failure of totals.failures) jobCtx.log.warn("service reconcile failed", { workspaceId, clientServiceId: failure.clientServiceId, error: failure.message });
      for (const warning of totals.warnings) jobCtx.log.warn(warning, { workspaceId });
    } catch (err) {
      sum.failed++;
      jobCtx.log.warn("workspace reconcile failed", { workspaceId, error: err instanceof Error ? err.message : String(err) });
    }
  }
  jobCtx.log.info("deadline reconcile done", { ...sum, workspaces: workspaceIds.length });
  return jobResult("Reconciled " + sum.services + " services in " + workspaceIds.length + " workspaces: " + sum.created + " added, " + sum.redated + " re-dated, " + sum.cancelled + " cancelled, " + sum.rulesAttached + " rules attached, " + sum.linked + " linked, " + sum.failed + " failed", good, sum.failed);
}
