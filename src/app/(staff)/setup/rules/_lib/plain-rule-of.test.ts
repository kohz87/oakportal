import { describe, expect, it } from "vitest";
import { DEADLINE_RULE_PRESETS } from "@/lib/deadlines/presets/deadline-rule-presets";
import { plainRuleOf, type StoredMilestone } from "./plain-rule-of";
import { toPresetSummaries } from "./to-preset-summaries";

const presets = toPresetSummaries(Object.values(DEADLINE_RULE_PRESETS));
const agm = DEADLINE_RULE_PRESETS.SG_AGM_DUE.definition.milestones[0];

function storedFromPreset(overrides: Partial<StoredMilestone> = {}): StoredMilestone {
  return {
    milestoneKey: agm.key,
    name: agm.name,
    dateExpression: agm.expression,
    businessDayAdjustment: agm.businessDayAdjustment,
    isActive: agm.isActive,
    ...overrides,
  };
}

describe("plainRuleOf", () => {
  it("shows the preset's own sentence for unedited AGM milestones", () => {
    expect(plainRuleOf("SG_AGM_DUE", presets, [storedFromPreset()])).toContain("six months");
  });

  it("describes the stored milestone once the amount is edited", () => {
    const edited = storedFromPreset({ dateExpression: { ...(agm.expression as object), amount: 7 } });
    const sentence = plainRuleOf("SG_AGM_DUE", presets, [edited]);
    expect(sentence).not.toContain("six months");
    expect(sentence).toContain("7 months");
    expect(sentence).not.toContain("Custom date rule");
  });

  it("describes a rule without a preset in plain words, never with its code", () => {
    const milestones: StoredMilestone[] = [{
      milestoneKey: "day-15",
      name: "Day 15",
      dateExpression: { kind: "DAY_OF_MONTH", day: 15 },
      businessDayAdjustment: "NONE",
      isActive: true,
    }];
    const sentence = plainRuleOf("MY_NEW_RULE", presets, milestones);
    expect(sentence).toBe("Day 15 of the month");
    expect(sentence).not.toMatch(/\b[A-Z]+(_[A-Z]+)+\b/);
  });

  it("does not show the preset sentence when its only milestone is switched off", () => {
    const sentence = plainRuleOf("SG_AGM_DUE", presets, [storedFromPreset({ isActive: false })]);
    expect(sentence).not.toContain("six months");
    expect(sentence).toBe("All milestones switched off");
  });

  it("returns an empty sentence when there are no milestones", () => {
    expect(plainRuleOf("SG_AGM_DUE", presets, [])).toBe("");
    expect(plainRuleOf("MY_NEW_RULE", presets, [])).toBe("");
  });

  it("still matches the preset when the stored expression has its keys in another order", () => {
    const expression = agm.expression as { kind: string; source: unknown; amount: number };
    const reordered = { amount: expression.amount, source: expression.source, kind: expression.kind };
    const sentence = plainRuleOf("SG_AGM_DUE", presets, [storedFromPreset({ dateExpression: reordered })]);
    expect(sentence).toContain("six months");
  });
});
