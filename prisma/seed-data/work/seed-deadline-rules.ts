import type { PrismaClient } from "../../../src/generated/prisma/client";
import { DEADLINE_RULE_PRESETS, DEADLINE_RULE_PRESET_CODES } from "../../../src/lib/deadlines/presets/deadline-rule-presets";
import { publishPresetRule } from "./publish-preset-rule";

// Creates and publishes the four reviewed SG presets (ECI, Form C, AGM, Annual return). Idempotent.
// Returns the rule ids keyed by rule code (SG_ECI, SG_FORM_C, SG_AGM_DUE, SG_ANNUAL_RETURN).
export async function seedDeadlineRules(db: PrismaClient, workspaceId: string): Promise<Map<string, string>> {
  const ids = new Map<string, string>();
  for (const presetCode of DEADLINE_RULE_PRESET_CODES) {
    const preset = DEADLINE_RULE_PRESETS[presetCode];
    const ruleId = await publishPresetRule(db, workspaceId, preset);
    ids.set(preset.definition.code, ruleId);
  }
  return ids;
}
