import type { FieldChoice } from "@/lib/forms/options/field-choice";
import type { PublicChoiceOption } from "./to-public-option";

// A public option back as a typed choice, so the page can check a draft with the same rules the server uses. Only the keys the
// checks read are carried; the stored entry is not.
export function publicOptionToChoice(option: PublicChoiceOption): FieldChoice {
  return {
    value: option.value,
    label: option.label,
    defaultSelected: option.defaultSelected,
    requiredSelected: option.requiredSelected,
    bodyHtml: null,
    tooltipText: option.tooltip,
    allowTextInput: option.other !== null,
    textInputLabel: option.other?.label ?? null,
    textInputPlaceholder: option.other?.placeholder ?? null,
    childSelectionMode: option.childMode,
    childOptions: option.children.map(publicOptionToChoice),
    condition: option.condition,
    stored: null,
  };
}
