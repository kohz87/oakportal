import { ValidationError } from "@/lib/errors";
import { buildDraftDefinition } from "./build-draft-definition";
import type { NewRuleValues } from "./new-rule-values";

// The definition for a rule created from scratch: one milestone, no parameters. Throws a ValidationError
// when the date rule cannot be read, so the form shows it.
export function buildNewRuleDefinition(values: NewRuleValues): Record<string, unknown> {
  const built = buildDraftDefinition({
    code: values.code.trim(),
    name: values.name,
    description: values.description,
    recurrence: values.recurrence,
    applicability: {},
    parameters: [],
    milestones: [
      {
        key: values.milestoneKey,
        name: values.milestoneName,
        description: "",
        type: values.milestoneType,
        businessDayAdjustment: "NONE",
        isActive: true,
        mode: "simple",
        simple: values.simple,
        json: "",
      },
    ],
  });
  if (Object.keys(built.localErrors).length > 0) throw new ValidationError("Some fields are invalid", built.localErrors);
  return built.definition;
}
