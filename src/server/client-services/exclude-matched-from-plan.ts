import type { CyclePlan } from "./build-cycle-plan";

// The plan without the deadlines already held elsewhere (see findCompanyDeadlineMatches), and without the cycles left empty.
export function excludeMatchedFromPlan(plan: CyclePlan, matchedKeys: ReadonlySet<string>): CyclePlan {
  if (matchedKeys.size === 0) return plan;
  const occurrences = plan.occurrences.filter((o) => !matchedKeys.has(o.cycleKey + "|" + o.milestoneKey + "|" + o.scheduleEntryKey));
  const used = new Set(occurrences.map((o) => o.cycleKey));
  return { ...plan, occurrences, cycles: plan.cycles.filter((c) => used.has(c.cycleKey)) };
}
