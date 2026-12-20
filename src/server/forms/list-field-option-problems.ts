// The problems a choice question's list has, each as its own code, so the builder and the preview can say each one in plain
// words. Pure: no database. Other question types have no choices to check and report none. Only duplicate_value blocks publishing.
import { readFieldOptions } from "@/lib/forms/options/read-field-option";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";

export type OptionProblem = "duplicate_value" | "min_selected_too_high" | "required_on_single" | "other_text_on_mapped" | "extras_on_dropdown";

const CHOICE_TYPES: readonly string[] = ["SINGLE_CHOICE", "MULTIPLE_CHOICE", "DROPDOWN"];

export function listFieldOptionProblems(field: { type: string; options: unknown; validation?: unknown }): OptionProblem[] {
  if (!CHOICE_TYPES.includes(field.type)) return [];
  const problems: OptionProblem[] = [];
  const entries = readFieldOptions(field.options);
  if (new Set(entries.map((entry) => entry.value)).size < entries.length) problems.push("duplicate_value");
  const minimum = readFieldValidation(field.validation).minSelectedOptions;
  if (field.type === "MULTIPLE_CHOICE" && typeof minimum === "number" && minimum > entries.length) problems.push("min_selected_too_high");
  if (field.type !== "MULTIPLE_CHOICE" && entries.some((entry) => entry.requiredSelected)) problems.push("required_on_single");
  const mapped = typeof field.options === "object" && field.options !== null && !Array.isArray(field.options) && typeof (field.options as { mapTo?: unknown }).mapTo === "string";
  if (mapped && field.type !== "DROPDOWN" && entries.some((entry) => entry.allowTextInput || entry.childOptions.length > 0)) problems.push("other_text_on_mapped");
  if (field.type === "DROPDOWN" && entries.some((entry) => entry.allowTextInput || entry.childOptions.length > 0 || entry.condition !== null)) problems.push("extras_on_dropdown");
  return problems;
}
