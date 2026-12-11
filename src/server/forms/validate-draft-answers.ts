import { ValidationError } from "@/lib/errors";
import type { AnswerField, AnswerValue, ValidatedAnswers } from "./answer-types";
import { isBlankAnswer } from "./is-blank-answer";
import { pruneHiddenAnswers } from "./rules/prune-hidden-answers";
import { validateFieldAnswer } from "./validate-field-answer";

// Like validateFormAnswers, but a blank answer is accepted anywhere: a draft is saved before it is finished. carried holds
// saved answers the post leaves out (ID numbers, read-only answers, files): they count for the rules but are not returned.
export function validateDraftAnswers(fields: readonly AnswerField[], answers: Record<string, unknown>, carried: Record<string, unknown> = {}): ValidatedAnswers {
  const seen: Record<string, unknown> = { ...answers };
  for (const [key, value] of Object.entries(carried)) if (isBlankAnswer(seen[key])) seen[key] = value;
  const { hidden } = pruneHiddenAnswers(fields, seen);
  const values: ValidatedAnswers = {};
  const fieldErrors: Record<string, string[]> = {};
  for (const field of fields) {
    if (hidden.has(field.key)) continue;
    const raw = answers[field.key];
    if (isBlankAnswer(raw)) continue;
    const result = validateFieldAnswer({ ...field, isRequired: false }, raw);
    if (result.error) fieldErrors[field.key] = [result.error];
    else if (result.value !== null) values[field.key] = result.value as AnswerValue;
  }
  if (Object.keys(fieldErrors).length > 0) throw new ValidationError("Some answers need another look.", fieldErrors);
  return values;
}