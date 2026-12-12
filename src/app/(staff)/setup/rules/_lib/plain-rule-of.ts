import { isDeepStrictEqual } from "node:util";
import { describeExpression } from "./describe-expression";
import type { PresetSummary } from "./rule-authority";

export type StoredMilestone = { milestoneKey: string; name: string; dateExpression: unknown; businessDayAdjustment: string; isActive: boolean };

// The plain sentence for a rule's dates. A reviewed preset whose stored milestones are still unedited shows the preset's own
// sentence; anything else is described from its active milestones. Never the rule code.
export function plainRuleOf(code: string, presets: readonly PresetSummary[], milestones: readonly StoredMilestone[]): string {
  const preset = presets.find((candidate) => candidate.code === code);
  const unedited = preset !== undefined
    && milestones.length === preset.milestones.length
    && milestones.every((stored) => {
      const match = preset.milestones.find((milestone) => milestone.key === stored.milestoneKey);
      return match !== undefined
        && isDeepStrictEqual(match.expression, stored.dateExpression)
        && match.businessDayAdjustment === stored.businessDayAdjustment
        && match.isActive === stored.isActive;
    });
  if (preset !== undefined && unedited) return preset.plainRule;
  if (milestones.length === 0) return "";
  const active = milestones.filter((milestone) => milestone.isActive);
  if (active.length === 0) return "All milestones switched off";
  return active.map((milestone) => describeExpression(milestone.dateExpression)).join("; ");
}
