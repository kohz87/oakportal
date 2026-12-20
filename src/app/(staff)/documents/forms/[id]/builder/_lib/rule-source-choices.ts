// The choices of an earlier question as the "Answer is" box in a show or hide rule offers them: the stored value, and the
// wording the client reads. Undefined when the question is not a choice question or has no choices, so the rule keeps its text
// box (a short text question can still carry a list it never uses).
import { choiceEditorLabel } from "@/server/forms/choice-editor-label";
import { readFieldOptions } from "@/lib/forms/options/read-field-option";
import { CHOICE_TYPES } from "../../../_lib/field-type-label";

export function ruleSourceChoices(field: { type: string; options: unknown }): { value: string; label: string }[] | undefined {
  if (!CHOICE_TYPES.includes(field.type as never)) return undefined;
  const entries = readFieldOptions(field.options);
  if (entries.length === 0) return undefined;
  return entries.map((entry) => ({ value: entry.value.trim(), label: choiceEditorLabel(entry.label) }));
}
