// One line per question that has a choice problem, in form order, for the builder and the preview to list above the form.
// Questions whose show or hide rule waits for a nested choice follow, since that rule can never be met.
import { listFieldOptionProblems } from "@/server/forms/list-field-option-problems";
import { optionProblemText } from "@/server/forms/option-problem-text";
import { findRulesOnNestedChoices } from "@/server/forms/rules/find-rules-on-nested-choices";

const NESTED_RULE_TEXT = "Its show or hide rule waits for a choice nested under another choice, which rules cannot see, so the rule never matches.";

export function formatFormOptionProblems(
  fields: readonly { key: string; label: string | null; type: string; options: unknown; condition: unknown; validation?: unknown }[],
): string[] {
  const lines: string[] = [];
  for (const field of fields) {
    const problems = listFieldOptionProblems(field);
    if (problems.length === 0) continue;
    const name = field.label !== null && field.label.trim() !== "" ? field.label : "Untitled question";
    lines.push(name + ": " + problems.map((problem) => optionProblemText(problem)).join(" "));
  }
  for (const name of findRulesOnNestedChoices(fields)) lines.push(name + ": " + NESTED_RULE_TEXT);
  return lines;
}
