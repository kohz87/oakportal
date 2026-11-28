import type { Prisma } from "@/generated/prisma/client";
import { computeOccurrenceDates } from "@/lib/deadlines/compute-occurrence-dates";
import { toSgMidnight } from "@/lib/deadlines/to-sg-midnight";
import { toStoredDate } from "@/lib/deadlines/to-stored-date";
import { hashJson } from "./hash-json";
import { holidayCoverageWarnings } from "./holiday-coverage-warnings";
import type { CatalogEntry } from "./load-rule-catalog";
import { obligationPeriodFromCycle } from "./obligation-period-from-cycle";
import type { PlanPeriod } from "./plan-period";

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
  // True when the period is a first period nobody confirmed, or the gap after a year-end change. Not part of the evaluation hash.
  periodProvisional: boolean;
};
// failures lists the rules whose dates could not be calculated (a missing input, say); the rest of the plan is still complete.
export type CyclePlan = {
  cycles: PlannedCycle[];
  occurrences: PlannedOccurrence[];
  failures: { ruleId: string; message: string }[];
  warnings: string[];
};

export type PlanInput = {
  // Periods per rule id: service cadence periods for rolling rules, obligation periods for the others.
  periodsByRule: Map<string, PlanPeriod[]>;
  rules: { ruleId: string; parameterValues: Record<string, unknown> }[];
  catalog: Map<string, CatalogEntry>;
  company: { financialYearEndDay: number | null; financialYearEndMonth: number | null; incorporationDate: Date | null };
  holidays: Date[];
  weekendDays?: readonly number[];
  calendarRevision?: number | null;
  // Stored dates. Deadlines of obligation periods are kept only when due inside this window (service start to horizon or end date).
  window?: { start: Date; end: Date };
};

// Runs the date engine for every rule and period. Pure apart from the engine call; nothing is written here.
// A rule that cannot be calculated is reported in failures and skipped; it does not stop the other rules.
export function buildCyclePlan(input: PlanInput): CyclePlan {
  const cycles: PlannedCycle[] = [];
  const occurrences: PlannedOccurrence[] = [];
  const failures: CyclePlan["failures"] = [];
  const fye =
    input.company.financialYearEndDay !== null && input.company.financialYearEndMonth !== null
      ? { day: input.company.financialYearEndDay, month: input.company.financialYearEndMonth }
      : null;
  const incorporationDate = input.company.incorporationDate ? toSgMidnight(input.company.incorporationDate) : null;
  const weekendDays = input.weekendDays ?? [0, 6];
  const inWindow = (due: Date): boolean => !input.window || (due >= input.window.start && due <= input.window.end);

  for (const rule of input.rules) {
    const version = input.catalog.get(rule.ruleId)?.version;
    if (!version) continue;
    const typeByMilestone = new Map(version.milestoneTemplates.map((t) => [t.milestoneKey, t.type]));
    const ruleCycles: PlannedCycle[] = [];
    const ruleOccurrences: PlannedOccurrence[] = [];
    try {
      for (const period of input.periodsByRule.get(rule.ruleId) ?? []) {
        const cycleKey = rule.ruleId + "|" + period.periodKey;
        const obligationPeriod = obligationPeriodFromCycle(period);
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
          weekendDays,
          obligationPeriod,
        });
        const periodOccurrences: PlannedOccurrence[] = [];
        for (const occ of computed) {
          const milestones = occ.milestones.length > 0 ? occ.milestones : [{ key: occ.key, label: occ.label, date: occ.dueDate }];
          for (const m of milestones) {
            const dueDate = toStoredDate(m.date);
            if (obligationPeriod && !inWindow(dueDate)) continue;
            periodOccurrences.push({
              cycleKey,
              ruleVersionId: version.id,
              milestoneKey: m.key,
              scheduleEntryKey: occ.key,
              deadlineType: (typeByMilestone.get(m.key) ?? "STATUTORY") as DeadlineTypeValue,
              dueDate,
              periodProvisional: period.needsReview === true,
            });
          }
        }
        if (periodOccurrences.length === 0) continue;
        ruleOccurrences.push(...periodOccurrences);
        ruleCycles.push({
          cycleKey,
          ruleId: rule.ruleId,
          ruleVersionId: version.id,
          periodKey: period.periodKey,
          periodStart: period.periodStart,
          periodEnd: period.periodEnd,
          evaluationHash: hashJson({
            ruleVersionId: version.id,
            periodKey: period.periodKey,
            periodStart: period.periodStart,
            periodEnd: period.periodEnd,
            parameterValues: rule.parameterValues,
            financialYearEnd: fye,
            weekendDays,
            calendarRevision: input.calendarRevision ?? null,
          }),
          parameterValues: rule.parameterValues as Prisma.InputJsonObject,
        });
      }
    } catch (err) {
      failures.push({ ruleId: rule.ruleId, message: err instanceof Error ? err.message : String(err) });
      continue;
    }
    cycles.push(...ruleCycles);
    occurrences.push(...ruleOccurrences);
  }
  return { cycles, occurrences, failures, warnings: holidayCoverageWarnings(input.holidays, occurrences) };
}
