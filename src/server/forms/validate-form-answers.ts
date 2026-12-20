import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { ValidationError } from "@/lib/errors";
import { type AnswerField, type AnswerValue, type ValidatedAnswers } from "./answer-types";
import { dropOffLockedPicks } from "./drop-off-locked-picks";
import { readRepeatSections } from "./repeat/read-repeat-sections";
import { resolveDynamicChoices } from "./repeat/resolve-dynamic-choices";
import { validateRepeatEntries } from "./repeat/validate-repeat-entries";
import { pruneHiddenAnswers } from "./rules/prune-hidden-answers";
import { validateFieldAnswer } from "./validate-field-answer";

// Checks every visible answer against its field. Fields hidden by a rule are skipped and their answers dropped; skip
// names questions that are not checked but whose answers still count for the rules.
// The questions of a repeating section are checked entry by entry (validateRepeatEntries): one list each, one slot per entry.
// Throws a ValidationError keyed by field key when anything is wrong; otherwise returns the kept answers.
// A wrong value in a read-only question is dropped, not reported: the person cannot correct it.
export function validateFormAnswers(fields: readonly AnswerField[], answers: Record<string, unknown>, skip?: ReadonlySet<string>): ValidatedAnswers {
  const checked = resolveDynamicChoices(fields, answers);
  const { answers: shown, hidden } = pruneHiddenAnswers(checked, dropOffLockedPicks(checked, answers));
  const today = singaporeDayKey(new Date());
  const inSection = new Set(readRepeatSections(checked).flatMap((section) => section.fields.map((member) => member.key)));
  const values: ValidatedAnswers = {};
  const fieldErrors: Record<string, string[]> = {};
  for (const field of checked) {
    if (hidden.has(field.key) || skip?.has(field.key) || inSection.has(field.key)) continue;
    const result = validateFieldAnswer(field, shown[field.key], { answers: shown, fields: [...checked], today });
    if (result.error) {
      if (!field.isReadOnly) fieldErrors[field.key] = [result.error];
    } else if (result.value !== null) values[field.key] = result.value;
  }
  const repeat = validateRepeatEntries(checked, shown, { mode: "submit", hiddenKeys: hidden });
  Object.assign(fieldErrors, repeat.errors);
  Object.assign(values, repeat.values);
  if (Object.keys(fieldErrors).length > 0) {
    throw new ValidationError("Some answers need another look.", fieldErrors);
  }
  return values;
}

export type { AnswerValue };
