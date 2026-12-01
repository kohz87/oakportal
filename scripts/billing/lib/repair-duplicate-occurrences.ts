import type { PrismaClient } from "../../../src/generated/prisma/client";
import { assertWorkspaceWritable } from "../../../src/lib/db/assert-workspace-writable";
import { cancelOpenOccurrences } from "../../../src/server/billing/generate/cancel-open-occurrences";
import { DUPLICATE_REASON } from "../../../src/server/billing/generate/cancellation-reasons";
import { findDuplicateOccurrences } from "../../../src/server/billing/generate/find-duplicate-occurrences";
import { planDuplicateResolution } from "../../../src/server/billing/generate/plan-duplicate-resolution";
import { asScopedTx } from "./as-scoped-tx";
import type { RepairOptions, RepairReport } from "./repair-report-types";
import { APPLY_TRANSACTION_OPTIONS } from "./apply-transaction-options";
import { writeRepairAudit } from "./write-repair-audit";

// Finds the charges (fee line and period) that have more than one live row and, with apply, cancels the extra rows of the
// clean ones through the generator's own cancellation (status Cancelled with a reason, never deleted). The row with the
// current generation keys is kept. Every other group is skipped and listed with its reason.
// Each workspace is handled alone. When applying, inside its transaction: the restore guard, then a fresh find and plan
// (so a row changed since an earlier read is judged on its present state), the cancellation, the audit row, and the report
// written (marked as a plan) before the transaction commits, and again marked committed once it has. A workspace id that does not exist is refused.
export async function repairDuplicateOccurrences(db: PrismaClient, options: RepairOptions): Promise<RepairReport> {
  const report: RepairReport = { mode: options.apply ? "apply" : "dry-run", state: "plan", committedWorkspaceIds: [], groupsFound: 0, cancelled: 0, resolved: [], skipped: [] };
  if (options.workspaceId && !(await db.workspace.findUnique({ where: { id: options.workspaceId }, select: { id: true } }))) {
    throw new Error("Workspace " + options.workspaceId + " does not exist.");
  }
  const workspaceIds = options.workspaceId ? [options.workspaceId] : (await db.workspace.findMany({ select: { id: true } })).map((row) => row.id);
  for (const workspaceId of workspaceIds) {
    const decide = async (client: unknown) => {
      const groups = await findDuplicateOccurrences(asScopedTx(client), workspaceId);
      return groups.map((group) => ({ group, plan: planDuplicateResolution(group) }));
    };
    const record = (decided: Awaited<ReturnType<typeof decide>>) => {
      report.groupsFound += decided.length;
      for (const { plan } of decided) {
        if (plan.action === "skip") report.skipped.push({ workspaceId, reason: plan.reason, ids: plan.ids });
        else report.resolved.push({ workspaceId, keepId: plan.keepId, cancelIds: plan.cancelIds });
      }
    };
    if (!options.apply) {
      record(await decide(db));
      continue;
    }
    await db.$transaction(async (tx) => {
      await assertWorkspaceWritable(workspaceId, tx);
      const decided = await decide(tx);
      const clean = decided.flatMap(({ plan }) => (plan.action === "cancel" ? [plan] : []));
      const count = await cancelOpenOccurrences(asScopedTx(tx), clean.flatMap((plan) => plan.cancelIds), DUPLICATE_REASON);
      record(decided);
      report.cancelled += count;
      if (clean.length > 0) await writeRepairAudit(tx, workspaceId, count, clean.map((plan) => ({ keepId: plan.keepId, cancelIds: plan.cancelIds })));
      // Still a plan here: the transaction has not committed, and a failure after this point rolls everything back.
      await options.writeReport(report);
    }, APPLY_TRANSACTION_OPTIONS);
    report.committedWorkspaceIds.push(workspaceId);
    await options.writeReport(report);
  }
  if (options.apply) report.state = "committed";
  await options.writeReport(report);
  return report;
}
