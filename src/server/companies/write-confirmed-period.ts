import { assertPeriodRules } from "./assert-period-rules";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { formatDayKey } from "@/lib/time/format-day-key";

export type ConfirmedPeriodData = {
  periodStart: string;
  periodEnd: string;
  yearsOfAssessment?: number[];
  notes?: string | null;
};

// Writes a confirmed financial period inside the caller's transaction: order, 18-month cap, not before incorporation,
// no overlap with another stored period, upsert by end date, and one FINANCIAL_PERIOD_CONFIRMED audit entry.
export async function writeConfirmedPeriod(
  tx: ScopedTx,
  ctx: Ctx,
  company: { id: string; name: string; incorporationDate: Date | null },
  data: ConfirmedPeriodData,
): Promise<{ id: string }> {
  await assertPeriodRules(tx, company, data);
  const start = dayKeyToDbDate(data.periodStart);
  const end = dayKeyToDbDate(data.periodEnd);
  const existing = await tx.companyFinancialPeriod.findFirst({ where: { companyId: company.id, periodEnd: end } });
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
    : await tx.companyFinancialPeriod.create({
        data: { ...fields, workspaceId: ctx.workspaceId, companyId: company.id, periodEnd: end },
      });
  await writeAudit(tx, ctx, {
    action: "FINANCIAL_PERIOD_CONFIRMED",
    resource: "companies",
    resourceId: company.id,
    summary:
      "Confirmed the financial period " + formatDayKey(data.periodStart) + " to " + formatDayKey(data.periodEnd) + " of " + company.name,
    before: existing ? { start: storedDayKey(existing.periodStart), end: storedDayKey(existing.periodEnd) } : undefined,
    after: { start: data.periodStart, end: data.periodEnd },
  });
  return { id: saved.id };
}
