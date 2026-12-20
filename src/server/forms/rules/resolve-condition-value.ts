// Turns the answer typed or picked for a show or hide rule into the stored value the client's answer is compared with. A stored
// value passes as it is; the wording of a choice (or its value with spaces and line breaks run together, as a posted form
// arrives) becomes that choice's stored value (trimmed, as a client's answer is); anything else, or wording two different choices share, is refused. Only a choice
// question has choices to pick from: any other question keeps the text as typed.
import { ValidationError } from "@/lib/errors";
import { choiceEditorLabel } from "@/server/forms/choice-editor-label";
import { readFieldOptions } from "@/lib/forms/options/read-field-option";

const CHOICE_TYPES: readonly string[] = ["SINGLE_CHOICE", "MULTIPLE_CHOICE", "DROPDOWN"];

export function resolveConditionValue(controller: { type: string; options: unknown }, equals: string): string {
  const entries = CHOICE_TYPES.includes(controller.type) ? readFieldOptions(controller.options) : [];
  if (entries.length === 0) return equals;
  if (entries.some((entry) => entry.value === equals)) return equals;
  const wanted = choiceEditorLabel(equals);
  const values = new Set(
    entries.filter((entry) => choiceEditorLabel(entry.label) === wanted || choiceEditorLabel(entry.value) === wanted).map((entry) => entry.value),
  );
  // A posted answer is trimmed before the rules run, so the rule keeps the trimmed value to be met.
  if (values.size === 1) return [...values][0].trim();
  const message = "Choose one of that question's choices.";
  throw new ValidationError(message, { condition: [message] });
}
