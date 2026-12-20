import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { ValidationError } from "@/lib/errors";
import type { AnswerField, AnswerValue, ValidatedAnswers } from "./answer-types";
import { isBlankAnswer } from "./is-blank-answer";
import { dropOffLockedPicks } from "./drop-off-locked-picks";
import { readRepeatSections } from "./repeat/read-repeat-sections";
import { resolveDynamicChoices } from "./repeat/resolve-dynamic-choices";
import { validateRepeatEntries } from "./repeat/validate-repeat-entries";
import { pruneHiddenAnswers } from "./rules/prune-hidden-answers";
import { validateFieldAnswer } from "./validate-field-answer";

// Like validateFormAnswers, but a blank answer is accepted anywhere: a draft is saved before it is finished. carried holds
// saved answers the post leaves out (ID numbers, read-only answers, files): they count for the rules but are not returned.
// A repeating section keeps every entry (a blank one too) so an added entry survives the save; it never refuses an entry.
export function validateDraftAnswers(fields: readonly AnswerField[], answers: Record<string, unknown>, carried: Record<string, unknown> = {}): ValidatedAnswers {
  const seen: Record<string, unknown> = { ...answers };
  for (const [key, value] of Object.entries(carried)) if (isBlankAnswer(seen[key])) seen[key] = value;
  const checked = resolveDynamicChoices(fields, seen);
  const { answers: shown, hidden } = pruneHiddenAnswers(checked, dropOffLockedPicks(checked, seen));
  const today = singaporeDayKey(new Date());
  const inSection = new Set(readRepeatSections(checked).flatMap((section) => section.fields.map((member) => member.key)));
  const values: ValidatedAnswers = {};
  const fieldErrors: Record<string, string[]> = {};
  for (const field of checked) {
    if (hidden.has(field.key) || inSection.has(field.key)) continue;
    const raw = answers[field.key];
    if (isBlankAnswer(raw)) continue;
    const result = validateFieldAnswer({ ...field, isRequired: false }, raw, { answers: seen, fields: [...checked], today, partial: true });
    if (result.error) fieldErrors[field.key] = [result.error];
    else if (result.value !== null) values[field.key] = result.value as AnswerValue;
  }
  Object.assign(values, validateRepeatEntries(checked, shown, { mode: "draft", hiddenKeys: hidden, carried }).values);
  if (Object.keys(fieldErrors).length > 0) throw new ValidationError("Some answers need another look.", fieldErrors);
  return values;
}
