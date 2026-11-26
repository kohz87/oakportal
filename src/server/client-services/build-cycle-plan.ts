import type { Prisma } from "@/generated/prisma/client";
import { computeOccurrenceDates } from "@/lib/deadlines/compute-occurrence-dates";
import { toSgMidnight } from "@/server/deadlines/to-sg-midnight";
import { toStoredDate } from "@/server/deadlines/to-stored-date";
import type { CyclePeriod } from "./build-cycle-periods";
import { hashJson } from "./hash-json";
import type { CatalogEntry } from "./load-rule-catalog";

export type DeadlineTypeValue = "STATUTORY" | "CLIENT" | "INTERNAL";
export type PlannedCycle = {
  cycleKey: string;
  ruleId: string;
  ruleVersionId: string;
  periodKey: string;
  periodStart: Date;
  periodEnd: Date;
  evaluationHash: string;
  parameterValues: Prisma.InputJsonObject;
};
export type PlannedOccurrence = {
  cycleKey: string;
  ruleVersionId: string;
  milestoneKey: string;
  scheduleEntryKey: string;
  deadlineType: DeadlineTypeValue;
  dueDate: Date;
};
export type CyclePlan = { cycles: PlannedCycle[]; occurrences: PlannedOccurrence[] };

export type PlanInput = {
  periods: CyclePeriod[];
  rules: { ruleId: string; parameterValues: Record<string, unknown> }[];
  catalog: Map<string, CatalogEntry>;
  company: { financialYearEndDay: number | null; financialYearEndMonth: number | null; incorporationDate: Date | null };
  holidays: Date[];
};

// Runs the date engine for every rule and period. Pure apart from the engine call; nothing is written here.
export function buildCyclePlan(input: PlanInput): CyclePlan {
  const cycles: PlannedCycle[] = [];
  const occurrences: PlannedOccurrence[] = [];
  const fye =
    input.company.financialYearEndDay !== null && input.company.financialYearEndMonth !== null
      ? { day: input.company.financialYearEndDay, month: input.company.financialYearEndMonth }
      : null;
  const incorporationDate = input.company.incorporationDate ? toSgMidnight(input.company.incorporationDate) : null;

  for (const rule of input.rules) {
    const version = input.catalog.get(rule.ruleId)?.version;
    if (!version) continue;
    const typeByMilestone = new Map(version.milestoneTemplates.map((t) => [t.milestoneKey, t.type]));
    for (const period of input.periods) {
      const cycleKey = rule.ruleId + "|" + period.periodKey;
      cycles.push({
        cycleKey,
        ruleId: rule.ruleId,
        ruleVersionId: version.id,
        periodKey: period.periodKey,
        periodStart: period.periodStart,
        periodEnd: period.periodEnd,
        evaluationHash: hashJson({ ruleVersionId: version.id, periodKey: period.periodKey, parameterValues: rule.parameterValues }),
        parameterValues: rule.parameterValues as Prisma.InputJsonObject,
      });
      const computed = computeOccurrenceDates({
        ruleVersion: {
          recurrence: version.recurrence,
          applicability: version.applicability,
          businessDayAdjustment: null,
          milestoneTemplates: version.milestoneTemplates.map((t) => ({
            key: t.milestoneKey,
            label: t.name,
            dateExpression: t.dateExpression,
            generationMode: t.generationMode,
            type: t.type,
            businessDayAdjustment: t.businessDayAdjustment,
          })),
        },
        parameterValues: rule.parameterValues,
        periodStart: toSgMidnight(period.periodStart),
        periodEnd: toSgMidnight(period.periodEnd),
        financialYearEnd: fye,
        incorporationDate,
        holidays: input.holidays,
      });
      for (const occ of computed) {
        const milestones = occ.milestones.length > 0 ? occ.milestones : [{ key: occ.key, label: occ.label, date: occ.dueDate }];
        for (const m of milestones) {
          occurrences.push({
            cycleKey,
            ruleVersionId: version.id,
            milestoneKey: m.key,
            scheduleEntryKey: occ.key,
            deadlineType: (typeByMilestone.get(m.key) ?? "STATUTORY") as DeadlineTypeValue,
            dueDate: toStoredDate(m.date),
          });
        }
      }
    }
  }
  return { cycles, occurrences };
}
