import { describe, expect, it } from "vitest";
import type { CyclePlan } from "./build-cycle-plan";
import { excludeMatchedFromPlan } from "./exclude-matched-from-plan";

const cycle = (key: string) => ({ cycleKey: key, ruleId: "r", ruleVersionId: "v", periodKey: key, periodStart: new Date(), periodEnd: new Date(), evaluationHash: "h", parameterValues: {} });
const occ = (cycleKey: string, milestoneKey: string) => ({ cycleKey, ruleVersionId: "v", milestoneKey, scheduleEntryKey: "", deadlineType: "STATUTORY" as const, dueDate: new Date(), periodProvisional: false });
const plan: CyclePlan = { cycles: [cycle("a"), cycle("b")], occurrences: [occ("a", "AGM"), occ("a", "AR"), occ("b", "AGM")], failures: [], warnings: [] };

describe("excludeMatchedFromPlan", () => {
  it("returns the plan as it is when nothing matched", () => {
    expect(excludeMatchedFromPlan(plan, new Set())).toBe(plan);
  });
  it("drops matched deadlines and the cycles left with none", () => {
    const result = excludeMatchedFromPlan(plan, new Set(["a|AGM|", "b|AGM|"]));
    expect(result.occurrences.map((o) => o.milestoneKey)).toEqual(["AR"]);
    expect(result.cycles.map((c) => c.cycleKey)).toEqual(["a"]);
  });
});
