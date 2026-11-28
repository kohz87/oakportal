import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { NotFoundError, PermissionError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { triggerDeadlineReconcile } from "@/server/client-services/trigger-deadline-reconcile";
import { removeFinancialPeriodSchema } from "./schemas";

// Removes a stored financial period, so the company's periods follow its year end again there, then re-plans the
// deadlines. Filed deadlines are never touched and worked-on ones are kept open for review.
export async function removeFinancialPeriod(ctx: Ctx, input: unknown): Promise<void> {
  const data = parseOrThrow(removeFinancialPeriodSchema, input);
  if (ctx.actor === "agent") throw new PermissionError("Agents cannot remove financial periods directly.");
  await requirePermission(ctx, "companies", "update");
  await getScopedDb(ctx).$transaction(async (tx) => {
    const row = await tx.companyFinancialPeriod.findFirst({ where: { id: data.periodId, companyId: data.companyId } });
    if (!row) throw new NotFoundError("Financial period not found.");
    await tx.companyFinancialPeriod.delete({ where: { id: row.id } });
    await writeAudit(tx, ctx, {
      action: "FINANCIAL_PERIOD_REMOVED",
      resource: "companies",
      resourceId: data.companyId,
      summary: "Removed the financial period " + storedDayKey(row.periodStart) + " to " + storedDayKey(row.periodEnd),
      before: { start: storedDayKey(row.periodStart), end: storedDayKey(row.periodEnd) },
    });
  });
  await triggerDeadlineReconcile(ctx.workspaceId, { companyId: data.companyId });
}
