import { logger } from "@/lib/log/logger";
import { errorMessage } from "@/lib/log/error-message";
import { reconcileWorkspaceDeadlines, type ReconcileScope } from "./reconcile-workspace-deadlines";

// Re-dates deadlines after something they depend on changed (year end, parameters, a rule, the calendar).
// Call it after the change is committed and its own permission check passed. It never throws: a failure here
// is logged and the daily job picks the work up again.
export async function triggerDeadlineReconcile(workspaceId: string, scope: ReconcileScope = {}): Promise<void> {
  try {
    const totals = await reconcileWorkspaceDeadlines(workspaceId, scope);
    for (const failure of totals.failures) logger.warn("deadline reconcile failed", { workspaceId, clientServiceId: failure.clientServiceId, error: failure.message });
  } catch (err) {
    logger.warn("deadline reconcile failed", { workspaceId, error: errorMessage(err) });
  }
}
