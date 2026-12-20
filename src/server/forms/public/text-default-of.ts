import { fieldDefaultAnswer } from "@/lib/forms/checks/field-default-answer";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import type { PublicFormField } from "./public-form-view";

// The answer a text, number, date or dropdown question starts with, from its default settings (null for none). A new entry of a
// repeating section starts with it, as the first one does.
export function textDefaultOf(field: PublicFormField, today: string): string | null {
  if (field.isReadOnly) return null;
  return fieldDefaultAnswer({ type: field.type, inputType: field.inputType, rules: field.validation ?? readFieldValidation({}), choices: field.options.map((option) => option.value) }, today);
}
