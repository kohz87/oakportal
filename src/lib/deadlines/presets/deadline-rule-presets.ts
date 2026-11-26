import type { DeadlineRulePreset, DeadlineRulePresetCode } from "./preset-types";
import { SG_AGM_PRESET } from "./preset-sg-agm";
import { SG_ANNUAL_RETURN_PRESET } from "./preset-sg-annual-return";
import { SG_ECI_PRESET } from "./preset-sg-eci";
import { SG_FORM_C_PRESET } from "./preset-sg-form-c";

// The reviewed statutory presets, keyed by their stable rule code.
export const DEADLINE_RULE_PRESETS: Record<DeadlineRulePresetCode, DeadlineRulePreset> = {
  SG_ECI: SG_ECI_PRESET,
  SG_FORM_C: SG_FORM_C_PRESET,
  SG_AGM_DUE: SG_AGM_PRESET,
  SG_ANNUAL_RETURN: SG_ANNUAL_RETURN_PRESET,
};

export const DEADLINE_RULE_PRESET_CODES = Object.keys(DEADLINE_RULE_PRESETS) as [DeadlineRulePresetCode, ...DeadlineRulePresetCode[]];
