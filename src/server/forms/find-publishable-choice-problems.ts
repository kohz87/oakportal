// The choice problems that stop publishing: choices that save the same answer, and show or hide rules that wait for a nested
// choice. Returns the question labels of each, in form order, so the caller can name them. Pure: no database.
import { listFieldOptionProblems } from "@/server/forms/list-field-option-problems";
import { findRulesOnNestedChoices } from "@/server/forms/rules/find-rules-on-nested-choices";

export function findPublishableChoiceProblems(questions: readonly { key: string; label: string | null; type: string; options: unknown; condition: unknown }[]): {
  duplicates: string[];
  nested: string[];
} {
  const duplicates = questions
    .filter((question) => listFieldOptionProblems(question).includes("duplicate_value"))
    .map((question) => (question.label !== null && question.label.trim() !== "" ? question.label : "Untitled question"));
  return { duplicates, nested: findRulesOnNestedChoices(questions) };
}
