// A question that another question's show or hide rule reads cannot be removed until that rule is changed. Otherwise the
// dependent question would be hidden for good, or the form would publish with a rule that points at nothing.
import { ValidationError } from "@/lib/errors";
import { ruleFieldKeys } from "@/server/forms/rules/rule-field-keys";

export function assertFieldRemovable(
  removed: { key: string },
  others: readonly { key: string; label: string | null; condition: unknown }[],
): void {
  const dependent = others.filter((other) => ruleFieldKeys(other.condition).includes(removed.key));
  if (dependent.length === 0) return;
  const names = dependent
    .slice(0, 3)
    .map((other) => (other.label !== null && other.label.trim() !== "" ? other.label : "Untitled question"))
    .join(", ");
  const more = dependent.length > 3 ? " and " + (dependent.length - 3) + " more" : "";
  const message =
    "Remove or change the show or hide rule on " + names + more + " first; " + (dependent.length === 1 ? "it uses" : "they use") + " this question.";
  throw new ValidationError(message, { fieldId: [message] });
}
