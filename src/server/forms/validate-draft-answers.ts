import { ValidationError } from "@/lib/errors";
import type { AnswerField, AnswerValue, ValidatedAnswers } from "./answer-types";
import { isBlankAnswer } from "./is-blank-answer";
import { isFieldVisible } from "./is-field-visible";
import { validateFieldAnswer } from "./validate-field-answer";

// Like validateFormAnswers, but a blank answer is accepted anywhere: a draft is saved before it is finished.
export function validateDraftAnswers(fields: readonly AnswerField[], answers: Record<string, unknown>): ValidatedAnswers {
  const values: ValidatedAnswers = {};
  const fieldErrors: Record<string, string[]> = {};
  for (const field of fields) {
    if (!isFieldVisible(field.condition, values)) continue;
    const raw = answers[field.key];
    if (isBlankAnswer(raw)) continue;
    const result = validateFieldAnswer({ ...field, isRequired: false }, raw);
    if (result.error) fieldErrors[field.key] = [result.error];
    else if (result.value !== null) values[field.key] = result.value as AnswerValue;
  }
  if (Object.keys(fieldErrors).length > 0) throw new ValidationError("Some answers need another look.", fieldErrors);
  return values;
}