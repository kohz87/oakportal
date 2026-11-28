import type { ScopedTx } from "@/lib/db/scoped-types";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";

export type CompletedFiling = {
  companyId: string;
  ruleCode: string;
  // The year of assessment: the occurrence's own value when set, else the year after the cycle's period end
  // (the same default the deadline engine uses).
  yearOfAssessment: number;
  completedAt: Date;
};

// Completed deadlines whose rule code is one of the codes given (for example SG_FORM_C), with their year of assessment.
export async function loadCompletedFilings(tx: ScopedTx, ruleCodes: readonly string[]): Promise<CompletedFiling[]> {
  if (ruleCodes.length === 0) return [];
  const rules = await tx.deadlineRule.findMany({ where: { code: { in: [...ruleCodes] } }, select: { id: true, code: true } });
  if (rules.length === 0) return [];
  const codeByRule = new Map(rules.map((rule) => [rule.id, rule.code]));
  const cycles = await tx.serviceCycle.findMany({
    where: { ruleId: { in: [...codeByRule.keys()] } },
    select: { id: true, ruleId: true, periodEnd: true },
  });
  if (cycles.length === 0) return [];
  const cycleById = new Map(cycles.map((cycle) => [cycle.id, cycle]));
  const filings = await tx.deadlineOccurrence.findMany({
    where: { cycleId: { in: [...cycleById.keys()] }, status: "COMPLETED", completedAt: { not: null } },
    select: { companyId: true, cycleId: true, yearOfAssessment: true, completedAt: true },
  });
  return filings.flatMap((filing) => {
    const cycle = cycleById.get(filing.cycleId);
    if (!cycle || !filing.completedAt) return [];
    return [{
      companyId: filing.companyId,
      ruleCode: codeByRule.get(cycle.ruleId) ?? "",
      yearOfAssessment: filing.yearOfAssessment ?? Number(storedDayKey(cycle.periodEnd).slice(0, 4)) + 1,
      completedAt: filing.completedAt,
    }];
  });
}
