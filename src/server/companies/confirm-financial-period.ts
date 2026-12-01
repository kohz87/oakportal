import { writeAudit } from "@/lib/audit/write-audit";
import { formatDayKey } from "@/lib/time/format-day-key";
import type { Ctx } from "@/lib/ctx/types";
import { addMonthsUtc } from "@/lib/deadlines/add-months-utc";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { spansOverlap } from "@/lib/deadlines/periods/spans-overlap";
import { shiftDayKey } from "@/lib/deadlines/shift-day-key";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, PermissionError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { triggerDeadlineReconcile } from "@/server/client-services/trigger-deadline-reconcile";
import { financialPeriodSchema } from "./schemas";

// Staff confirm a real financial period (for example a first period longer than the year-end rule suggests). It becomes
// the authority for the filings of that period; the company's deadlines are re-planned afterwards. A period can be up
// to 18 months long, cannot start before the company existed and cannot overlap another stored period.
export async function confirmFinancialPeriod(ctx: Ctx, input: unknown): Promise<{ id: string; periodStart: string; periodEnd: string }> {
  const data = parseOrThrow(financialPeriodSchema, input);
  if (ctx.actor === "agent") throw new PermissionError("Agents cannot confirm financial periods directly.");
  await requirePermission(ctx, "companies", "update");
  const start = dayKeyToDbDate(data.periodStart);
  const end = dayKeyToDbDate(data.periodEnd);
  const row = await getScopedDb(ctx).$transaction(async (tx) => {
    const company = await tx.company.findFirst({ where: { id: data.companyId, deletedAt: null } });
    if (!company) throw new NotFoundError("Company not found.");
    if (data.periodStart > data.periodEnd) {
      throw new ValidationError("The period must end after it starts.", { periodEnd: ["The period must end after it starts."] });
    }
    if (data.periodEnd > shiftDayKey(storedDayKey(addMonthsUtc(start, 18)), -1)) {
      throw new ValidationError("A financial period cannot be longer than 18 months.", { periodEnd: ["A financial period cannot be longer than 18 months."] });
    }
    if (company.incorporationDate && start < company.incorporationDate) {
      throw new ValidationError("The period cannot start before the company was incorporated.", { periodStart: ["The period cannot start before the company was incorporated."] });
    }
    const others = await tx.companyFinancialPeriod.findMany({ where: { companyId: data.companyId, periodEnd: { not: end } } });
    for (const other of others) {
      const span = { start: storedDayKey(other.periodStart), end: storedDayKey(other.periodEnd) };
      if (spansOverlap({ start: data.periodStart, end: data.periodEnd }, span)) {
        throw new ConflictError("This period overlaps the confirmed period " + span.start + " to " + span.end + ".");
      }
    }
    const existing = await tx.companyFinancialPeriod.findFirst({ where: { companyId: data.companyId, periodEnd: end } });
    const fields = {
      periodStart: start,
      yearsOfAssessment: data.yearsOfAssessment ?? [],
      provenance: "CONFIRMED" as const,
      confirmedAt: new Date(),
      confirmedById: ctx.userId,
      notes: data.notes ?? null,
    };
    const saved = existing
      ? await tx.companyFinancialPeriod.update({ where: { id: existing.id }, data: fields })
      : await tx.companyFinancialPeriod.create({ data: { ...fields, workspaceId: ctx.workspaceId, companyId: data.companyId, periodEnd: end } });
    await writeAudit(tx, ctx, {
      action: "FINANCIAL_PERIOD_CONFIRMED",
      resource: "companies",
      resourceId: data.companyId,
      summary: "Confirmed the financial period " + formatDayKey(data.periodStart) + " to " + formatDayKey(data.periodEnd) + " of " + company.name,
      before: existing ? { start: storedDayKey(existing.periodStart), end: storedDayKey(existing.periodEnd) } : undefined,
      after: { start: data.periodStart, end: data.periodEnd },
    });
    return saved;
  });
  await triggerDeadlineReconcile(ctx.workspaceId, { companyId: data.companyId });
  return { id: row.id, periodStart: data.periodStart, periodEnd: data.periodEnd };
}
