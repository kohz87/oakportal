import { isListInputType } from "@/lib/forms/is-list-input-type";
import { readOptionsColumn } from "@/server/forms/read-options-column";

const CHOICE_TYPES: readonly string[] = ["SINGLE_CHOICE", "MULTIPLE_CHOICE", "DROPDOWN"];

// Whether a question can be required of a client. A read-only question is never posted by the browser, and a hidden one is
// never shown, so requiring either would block the client from finishing with no way to fix it. The same goes for a choice
// question that has no choices. The two imported list questions (shareholdings, positions) are never required: they are a
// plain box this round, and a form that published with one must still submit.
export function isAnswerRequired(field: { isRequired: boolean; isReadOnly: boolean; type: string; options?: unknown; inputType?: string | null }): boolean {
  if (CHOICE_TYPES.includes(field.type) && "options" in field && readOptionsColumn(field.options).choices.length === 0) return false;
  if (isListInputType(field.inputType)) return false;
  return field.isRequired && !field.isReadOnly && field.type !== "HIDDEN";
}
