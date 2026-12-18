import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, PermissionError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { triggerDeadlineReconcile } from "@/server/client-services/trigger-deadline-reconcile";
import { financialPeriodSchema } from "./schemas";
import { writeConfirmedPeriod } from "./write-confirmed-period";

// Staff confirm a real financial period (for example a first period longer than the year-end rule suggests). It becomes
// the authority for the filings of that period; the company's deadlines are re-planned afterwards. A period can be up
// to 18 months long, cannot start before the company existed and cannot overlap another stored period.
export async function confirmFinancialPeriod(ctx: Ctx, input: unknown): Promise<{ id: string; periodStart: string; periodEnd: string }> {
  const data = parseOrThrow(financialPeriodSchema, input);
  if (ctx.actor === "agent") throw new PermissionError("Agents cannot confirm financial periods directly.");
  await requirePermission(ctx, "companies", "update");
  const row = await getScopedDb(ctx).$transaction(async (tx) => {
    const company = await tx.company.findFirst({ where: { id: data.companyId, deletedAt: null } });
    if (!company) throw new NotFoundError("Company not found.");
    return writeConfirmedPeriod(tx, ctx, company, data);
  });
  await triggerDeadlineReconcile(ctx.workspaceId, { companyId: data.companyId });
  return { id: row.id, periodStart: data.periodStart, periodEnd: data.periodEnd };
}
