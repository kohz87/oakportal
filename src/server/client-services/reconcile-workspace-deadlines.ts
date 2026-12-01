import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { errorMessage } from "@/lib/log/error-message";
import { reconcileServiceDeadlines } from "./reconcile-service-deadlines";

export type ReconcileScope = { clientServiceId?: string; companyId?: string; ruleId?: string };
export type WorkspaceReconcileTotals = {
  services: number;
  created: number;
  redated: number;
  cancelled: number;
  kept: number;
  rulesAttached: number;
  linked: number;
  failures: { clientServiceId: string; message: string }[];
  warnings: string[];
};

// Reconciles the active services of one workspace (all of them, or those of one service, company or rule) as the
// system (the caller builds the system ctx with DEADLINE_RECONCILE_GRANTS). Each service has its own try/catch, so one failure does not stop the rest. Idempotent.
export async function reconcileWorkspaceDeadlines(ctx: Ctx, scope: ReconcileScope = {}): Promise<WorkspaceReconcileTotals> {
  const services = await getScopedDb(ctx).clientService.findMany({
    where: {
      status: "ACTIVE",
      deletedAt: null,
      // An archived company keeps its deadlines exactly as they are.
      company: { deletedAt: null },
      ...(scope.clientServiceId ? { id: scope.clientServiceId } : {}),
      ...(scope.companyId ? { companyId: scope.companyId } : {}),
      ...(scope.ruleId ? { deadlineRules: { some: { ruleId: scope.ruleId } } } : {}),
    },
    select: { id: true },
  });
  const totals: WorkspaceReconcileTotals = { services: services.length, created: 0, redated: 0, cancelled: 0, kept: 0, rulesAttached: 0, linked: 0, failures: [], warnings: [] };
  for (const service of services) {
    try {
      const result = await reconcileServiceDeadlines(ctx, { clientServiceId: service.id });
      totals.created += result.created;
      totals.redated += result.redated;
      totals.cancelled += result.cancelled;
      totals.kept += result.kept;
      totals.rulesAttached += result.rulesAttached;
      totals.linked += result.linked;
      for (const warning of result.warnings) if (!totals.warnings.includes(warning)) totals.warnings.push(warning);
    } catch (err) {
      totals.failures.push({ clientServiceId: service.id, message: errorMessage(err) });
    }
  }
  return totals;
}
