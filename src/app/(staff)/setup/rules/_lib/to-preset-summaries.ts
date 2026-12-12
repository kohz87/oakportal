import type { DeadlineRulePreset } from "@/lib/deadlines/presets/preset-types";
import type { PresetSummary } from "./rule-authority";

// The reviewed presets as the plain fields the pages and forms need.
export function toPresetSummaries(presets: readonly DeadlineRulePreset[]): PresetSummary[] {
  return presets.map((preset) => ({
    code: preset.code,
    name: preset.definition.name,
    authority: preset.authority,
    plainRule: preset.plainRule,
    milestones: preset.definition.milestones.map((milestone) => ({
      key: milestone.key,
      expression: milestone.expression,
      businessDayAdjustment: milestone.businessDayAdjustment,
      isActive: milestone.isActive,
    })),
  }));
}
