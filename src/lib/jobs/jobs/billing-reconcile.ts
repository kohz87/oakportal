import { listActiveWorkspaceIds } from "@/lib/workspace/list-active-workspace-ids";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { reconcileBilling } from "@/server/billing/reconcile/reconcile-billing";
import { jobResult } from "../job-result";
import type { JobContext } from "../types";

// Grants the billing reconcile needs as the system: it reads and writes billing rows only.
export const BILLING_RECONCILE_GRANTS: readonly string[] = ["billing:read", "billing:create", "billing:update"];

// Regenerates billing occurrences and the coverage issues in every active workspace. One failing workspace does
// not stop the others. Idempotent: a second run on unchanged data creates and changes nothing.
export async function billingReconcileJob(jobCtx: JobContext): Promise<string> {
  const workspaceIds = await listActiveWorkspaceIds();
  const today = singaporeDayKey(new Date());
  let created = 0;
  let failed = 0;
  for (const workspaceId of workspaceIds) {
    try {
      const ctx = makeSystemCtx(workspaceId, "Billing reconcile", BILLING_RECONCILE_GRANTS);
      const result = await reconcileBilling(ctx, today);
      created += result.generation.created;
    } catch (err) {
      failed += 1;
      jobCtx.log.warn("billing reconcile failed", { workspaceId, error: err instanceof Error ? err.message : String(err) });
    }
  }
  jobCtx.log.info("billing reconcile done", { workspaces: workspaceIds.length, created, failed });
  return jobResult("Billing reconciled in " + workspaceIds.length + " workspaces: " + created + " occurrences added, " + failed + " failed", workspaceIds.length - failed, failed);
}
