// Publishing is refused for two choice problems only: two choices saving the same answer, and a show or hide rule that waits
// for a nested choice. Other choice problems are shown to staff but never block publishing.
import { ValidationError } from "@/lib/errors";
import { listFieldOptionProblems } from "@/server/forms/list-field-option-problems";
import { findRulesOnNestedChoices } from "@/server/forms/rules/find-rules-on-nested-choices";

export function assertFormPublishableChoices(
  questions: readonly { key: string; label: string | null; type: string; options: unknown; condition: unknown }[],
): void {
  // Up to three names, then "and N more". The verb agrees with the full count, not with the names listed.
  const namesOf = (labels: readonly string[]): string =>
    labels.slice(0, 3).join(", ") + (labels.length > 3 ? " and " + (labels.length - 3) + " more" : "");

  const duplicates = questions
    .filter((question) => listFieldOptionProblems(question).includes("duplicate_value"))
    .map((question) => (question.label !== null && question.label.trim() !== "" ? question.label : "Untitled question"));
  if (duplicates.length > 0) {
    throw new ValidationError(
      "Publishing is blocked: " + namesOf(duplicates) + (duplicates.length === 1 ? " has" : " have") +
        " choices that save the same answer. Add one of them again as a new line with different wording, save, then remove the old line.",
    );
  }

  const nested = findRulesOnNestedChoices(questions);
  if (nested.length > 0) {
    throw new ValidationError(
      "Publishing is blocked: " + namesOf(nested) + (nested.length === 1 ? " has" : " have") +
        " a show or hide rule that depends on a choice that is not shown. Change the rule first.",
    );
  }
}
