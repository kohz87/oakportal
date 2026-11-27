import type { FormFieldType } from "@/generated/prisma/enums";
import { ValidationError } from "@/lib/errors";
import type { AnswerField } from "@/server/forms/answer-types";
import { validateFormAnswers } from "@/server/forms/validate-form-answers";
import type { PublicFormField } from "./public-form-view";

// The questions a saved set of answers still gets wrong, with one plain line each, keyed by question key. Used to mark
// the fields when the page opens again after a submit that failed. Files kept on the draft count as answered.
// The message is chosen by the server from the validator, never taken from the URL.
export function pageFieldErrors(
  fields: readonly PublicFormField[],
  answers: Record<string, unknown>,
  fileKeys: readonly string[],
): Record<string, string> {
  // An ID number is kept encrypted on the draft ({ masked, encrypted }) and merged back when the form is submitted, so a stored one counts as answered.
  const kept = new Set(fields.filter((field) => field.isIdNumber && typeof answers[field.key] === "object" && answers[field.key] !== null && "encrypted" in (answers[field.key] as object)).map((field) => field.key));
  const answerFields: AnswerField[] = fields.filter((field) => !kept.has(field.key)).map((field) => ({
    key: field.key,
    type: field.type as FormFieldType,
    label: field.label,
    isRequired: field.isRequired,
    choices: field.options.map((option) => option.value),
    mapTo: null,
    isIdNumber: field.isIdNumber,
    condition: field.condition,
  }));
  const stand: Record<string, unknown> = { ...answers };
  for (const key of fileKeys) stand[key] = ["kept-file"];
  try {
    validateFormAnswers(answerFields, stand);
  } catch (err) {
    if (!(err instanceof ValidationError)) throw err;
    const lines: Record<string, string> = {};
    for (const [key, messages] of Object.entries(err.fieldErrors)) if (messages[0]) lines[key] = messages[0];
    return lines;
  }
  return {};
}
