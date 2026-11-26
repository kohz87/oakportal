import { buildRecurrence } from "./build-recurrence";
import { milestoneToDefinition } from "./milestone-to-definition";
import type { MilestoneDraft } from "./milestone-draft";
import type { ParameterDraft } from "./parameter-draft";
import { parameterToDefinition } from "./parameter-to-definition";
import { parseWholeNumber } from "./parse-whole-number";
import type { RecurrenceDraft } from "./recurrence-draft";

export type DraftInputs = {
  code: string;
  name: string;
  description: string;
  recurrence: RecurrenceDraft;
  applicability: unknown;
  parameters: ParameterDraft[];
  milestones: MilestoneDraft[];
};

export type BuiltDefinition = {
  definition: Record<string, unknown>;
  // Keys use the stored path, for example "definition.milestones.0.expression".
  localErrors: Record<string, string[]>;
};

// The whole rule definition for the draft editor. Problems that the server cannot see (text that is not
// JSON, numbers out of range) are reported in localErrors and the form is not submitted.
export function buildDraftDefinition(input: DraftInputs): BuiltDefinition {
  const localErrors: Record<string, string[]> = {};
  const milestones = input.milestones.map((draft, index) => {
    const result = milestoneToDefinition(draft, index);
    if (result.error) (localErrors["definition.milestones." + index + ".expression"] ??= []).push(result.error);
    return result.milestone;
  });
  if (input.recurrence.kind === "CUSTOM" && parseWholeNumber(input.recurrence.interval, 1, 120) === null) {
    localErrors["definition.recurrence.interval"] = ["Enter whole months from 1 to 120."];
  }
  return {
    definition: {
      code: input.code,
      name: input.name.trim(),
      description: input.description.trim() || null,
      recurrence: buildRecurrence(input.recurrence),
      applicability: input.applicability ?? {},
      parameters: input.parameters.map(parameterToDefinition),
      milestones,
    },
    localErrors,
  };
}
