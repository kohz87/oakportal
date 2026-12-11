import { ValidationError } from "@/lib/errors";
import { type AnswerField, type AnswerValue, type ValidatedAnswers } from "./answer-types";
import { pruneHiddenAnswers } from "./rules/prune-hidden-answers";
import { validateFieldAnswer } from "./validate-field-answer";

// Checks every visible answer against its field. Fields hidden by a rule are skipped and their answers dropped; skip
// names questions that are not checked but whose answers still count for the rules.
// Throws a ValidationError keyed by field key when anything is wrong; otherwise returns the kept answers.
// A wrong value in a read-only question is dropped, not reported: the person cannot correct it.
export function validateFormAnswers(fields: readonly AnswerField[], answers: Record<string, unknown>, skip?: ReadonlySet<string>): ValidatedAnswers {
  const { answers: shown, hidden } = pruneHiddenAnswers(fields, answers);
  const values: ValidatedAnswers = {};
  const fieldErrors: Record<string, string[]> = {};
  for (const field of fields) {
    if (hidden.has(field.key) || skip?.has(field.key)) continue;
    const result = validateFieldAnswer(field, shown[field.key]);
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
