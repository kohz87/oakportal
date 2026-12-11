import { ValidationError } from "@/lib/errors";
import { type AnswerField, type AnswerValue, type ValidatedAnswers } from "./answer-types";
import { isFieldVisible } from "./is-field-visible";
import { validateFieldAnswer } from "./validate-field-answer";

// Checks every visible answer against its field. Fields hidden by a condition are skipped and dropped.
// Throws a ValidationError keyed by field key when anything is wrong; otherwise returns the kept answers.
// A wrong value in a read-only question is dropped, not reported: the person cannot correct it.
export function validateFormAnswers(fields: readonly AnswerField[], answers: Record<string, unknown>): ValidatedAnswers {
  const values: ValidatedAnswers = {};
  const fieldErrors: Record<string, string[]> = {};
  for (const field of fields) {
    if (!isFieldVisible(field.condition, values)) continue;
    const result = validateFieldAnswer(field, answers[field.key]);
    if (result.error) {
      if (!field.isReadOnly) fieldErrors[field.key] = [result.error];
    } else if (result.value !== null) values[field.key] = result.value;
  }
  if (Object.keys(fieldErrors).length > 0) {
    throw new ValidationError("Some answers need another look.", fieldErrors);
  }
  return values;
}

export type { AnswerValue };
