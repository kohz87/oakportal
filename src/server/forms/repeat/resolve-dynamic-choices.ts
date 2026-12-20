import type { AnswerField } from "@/server/forms/answer-types";
import { dropIdNumberLink } from "./drop-id-number-link";
import { repeatDropdownOptions } from "./repeat-dropdown-options";

// Populates choices on dropdown fields linked to a repeating section, returning the same array when nothing changes.
export function resolveDynamicChoices(fields: readonly AnswerField[], answers: Record<string, unknown>): AnswerField[] {
  let changed = false;
  const next = fields.map((field) => {
    if (field.type !== "DROPDOWN") return field;
    const options = repeatDropdownOptions(dropIdNumberLink(field.validation, fields), answers);
    if (options === null) return field;
    changed = true;
    // A dropdown that is checked as a choice question offers the same people as its options.
    const offered = options.map((option) => ({ value: option.value, label: option.label, defaultSelected: false, requiredSelected: false, bodyHtml: null, tooltipText: null, allowTextInput: false, textInputLabel: null, textInputPlaceholder: null, childSelectionMode: "multiple" as const, childOptions: [], condition: null, stored: null }));
    return { ...field, choices: options.map((option) => option.value), ...(field.choiceRules ? { choiceRules: { ...field.choiceRules, options: offered } } : {}) };
  });
  return changed ? next : (fields as AnswerField[]);
}
