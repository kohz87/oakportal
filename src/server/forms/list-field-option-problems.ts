// The problems a choice question's list has, each as its own code, so the builder and the preview can say each one in plain
// words. Pure: no database. Other question types have no choices to check and report none.
import { readStoredChoices } from "@/server/forms/read-stored-choices";
import { readStoredList } from "@/server/forms/read-stored-list";

export type OptionProblem = "duplicate_value" | "text_box_not_shown" | "nested_choices" | "choice_rule";

const CHOICE_TYPES: readonly string[] = ["SINGLE_CHOICE", "MULTIPLE_CHOICE", "DROPDOWN"];

export function listFieldOptionProblems(field: { type: string; options: unknown }): OptionProblem[] {
  if (!CHOICE_TYPES.includes(field.type)) return [];
  const problems: OptionProblem[] = [];
  const entries = readStoredChoices(field.options);
  if (new Set(entries.map((entry) => entry.value)).size < entries.length) problems.push("duplicate_value");
  const items = readStoredList(field.options).filter(
    (item): item is Record<string, unknown> => item !== null && typeof item === "object" && !Array.isArray(item),
  );
  if (items.some((item) => item.allowTextInput === true)) problems.push("text_box_not_shown");
  if (items.some((item) => Array.isArray(item.childOptions) && item.childOptions.length > 0)) problems.push("nested_choices");
  if (items.some((item) => item.condition !== null && typeof item.condition === "object")) problems.push("choice_rule");
  return problems;
}
