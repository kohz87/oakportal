import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { addMonthsUtc } from "@/lib/deadlines/add-months-utc";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { planFinancialPeriods } from "@/lib/deadlines/periods/plan-financial-periods";
import { isValidFye } from "@/lib/deadlines/periods/is-valid-fye";
import type { FinancialPeriodFact } from "@/lib/deadlines/periods/period-types";
import { sgToday } from "@/lib/deadlines/sg-today";
import { shiftDayKey } from "@/lib/deadlines/shift-day-key";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { fyeLabel } from "@/lib/labels/fye-label";
import type { ScopedTransactionClient } from "@/server/client-services/apply-cycle-plan-diff";
import { LOOKBACK_MONTHS } from "@/server/client-services/build-rule-periods";

type Fye = { financialYearEndDay: number | null; financialYearEndMonth: number | null };

export type FyeChange = "changed" | "corrected";

// When the year end changes, the periods that already ended under the OLD year end really happened: their filings are
// still owed or already filed. This writes them as stored financial periods (inside the caller's transaction), so the
// re-plan that follows keeps them and plans the new year end only after the last one. Returns how many were written.
export async function keepPastFinancialPeriods(
  tx: ScopedTransactionClient,
  ctx: Ctx,
  input: { companyId: string; companyName: string; before: Fye & { incorporationDate: Date | null }; after: Fye; fyeChange?: FyeChange },
): Promise<number> {
  const { before, after } = input;
  // "corrected": the old year end was wrong, so its periods and deadlines are not kept.
  if (input.fyeChange === "corrected") return 0;
  if (!isValidFye(before.financialYearEndMonth, before.financialYearEndDay)) return 0;
  if (before.financialYearEndDay === after.financialYearEndDay && before.financialYearEndMonth === after.financialYearEndMonth) return 0;

  const services = await tx.clientService.findMany({ where: { companyId: input.companyId, deletedAt: null }, select: { startDate: true } });
  const earliest = services.reduce((min, s) => (s.startDate < min ? s.startDate : min), sgToday());
  const fromEnd = storedDayKey(addMonthsUtc(earliest, -(LOOKBACK_MONTHS + 12)));
  const toEnd = shiftDayKey(storedDayKey(sgToday()), -1);
  const rows = await tx.companyFinancialPeriod.findMany({ where: { companyId: input.companyId } });
  const confirmedPeriods: FinancialPeriodFact[] = rows.map((row) => ({
    id: row.id,
    start: storedDayKey(row.periodStart),
    end: storedDayKey(row.periodEnd),
    yearsOfAssessment: row.yearsOfAssessment,
    source: "CONFIRMED",
  }));
  const plan = planFinancialPeriods(
    {
      financialYearEndMonth: before.financialYearEndMonth,
      financialYearEndDay: before.financialYearEndDay,
      incorporationDate: before.incorporationDate ? storedDayKey(before.incorporationDate) : null,
      confirmedPeriods,
    },
    fromEnd,
    toEnd,
  );
  // An unconfirmed first period is only a guess from the incorporation date: it is never frozen here.
  let derived = plan.periods.filter((p) => p.source === "DERIVED" && !p.reviewReasons.includes("FIRST_FINANCIAL_PERIOD_UNCONFIRMED"));
  if (input.fyeChange === undefined) {
    // Callers that cannot ask (intake, agents): keep only periods that already have a live deadline (open, completed or waived).
    const live = await tx.deadlineOccurrence.findMany({
      where: { companyId: input.companyId, status: { not: "CANCELLED" } },
      select: { cycleId: true },
    });
    const cycles = await tx.serviceCycle.findMany({ where: { id: { in: [...new Set(live.map((o) => o.cycleId))] } }, select: { periodEnd: true } });
    const liveEnds = new Set(cycles.map((c) => storedDayKey(c.periodEnd)));
    derived = derived.filter((p) => liveEnds.has(p.end));
  }
  if (derived.length === 0) return 0;
  const note =
    "Kept when the year end changed from " + (fyeLabel(before.financialYearEndDay, before.financialYearEndMonth) ?? "none") +
    " to " + (fyeLabel(after.financialYearEndDay, after.financialYearEndMonth) ?? "none") +
    ". Check it on the company's Financial periods card.";
  const written = await tx.companyFinancialPeriod.createMany({
    skipDuplicates: true,
    data: derived.map((p) => ({
      workspaceId: ctx.workspaceId,
      companyId: input.companyId,
      periodStart: dayKeyToDbDate(p.start),
      periodEnd: dayKeyToDbDate(p.end),
      yearsOfAssessment: [],
      provenance: "CONFIRMED" as const,
      confirmedAt: null,
      confirmedById: null,
      notes: note,
    })),
  });
  if (written.count > 0) {
    await writeAudit(tx, ctx, {
      action: "FINANCIAL_PERIODS_KEPT",
      resource: "companies",
      resourceId: input.companyId,
      summary: "Kept " + written.count + " past financial period" + (written.count === 1 ? "" : "s") + " of " + input.companyName + " at the year-end change",
      after: { periods: derived.map((p) => ({ start: p.start, end: p.end })) },
    });
  }
  return written.count;
}
