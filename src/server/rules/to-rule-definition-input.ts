import type { PresetDefinition } from "@/lib/deadlines/presets/preset-types";
import type { RuleDefinitionInput } from "./schemas";

// A stored preset definition as the rule definition input. Drops the preset-only schemaVersion key.
export function toRuleDefinitionInput(definition: PresetDefinition): RuleDefinitionInput {
  return {
    code: definition.code,
    name: definition.name,
    description: definition.description,
    recurrence: definition.recurrence,
    applicability: definition.applicability,
    parameters: definition.parameters,
    milestones: definition.milestones,
  };
}
