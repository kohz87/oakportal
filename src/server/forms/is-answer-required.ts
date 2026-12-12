import { readFieldOptions } from "./field-options";

const CHOICE_TYPES: readonly string[] = ["SINGLE_CHOICE", "MULTIPLE_CHOICE", "DROPDOWN"];

// Whether a question can be required of a client. A read-only question is never posted by the browser, and a hidden one is
// never shown, so requiring either would block the client from finishing with no way to fix it. The same goes for a choice
// question that has no choices.
export function isAnswerRequired(field: { isRequired: boolean; isReadOnly: boolean; type: string; options?: unknown }): boolean {
  if (CHOICE_TYPES.includes(field.type) && "options" in field && readFieldOptions(field.options).choices.length === 0) return false;
  return field.isRequired && !field.isReadOnly && field.type !== "HIDDEN";
}
