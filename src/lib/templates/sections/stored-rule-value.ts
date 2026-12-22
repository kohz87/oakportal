import { RECORD_CODE_CHOICES } from "./record-code-choices";

// A value of a rule's field as the record stores it: "Private limited" and "PRIVATE_LIMITED" are both PRIVATE_LIMITED for the entity type.
// Any other field, or a text that is none of its values, comes back as it is.
export function storedRuleValue(field: string, text: string): string {
  return RECORD_CODE_CHOICES.get(field)?.find((choice) => choice.value === text || choice.label === text)?.value ?? text;
}
