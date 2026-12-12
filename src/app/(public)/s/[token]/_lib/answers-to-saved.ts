import type { SigningAnswers } from "./signing-model";

// The shape kept in this tab's session storage: the same keys the old page used, so answers it saved are still restored.
export function answersToSaved(answers: SigningAnswers): Record<string, string> {
  const saved: Record<string, string> = {};
  for (const [id, value] of Object.entries(answers.fields)) saved["field-" + id] = value;
  if (answers.signature !== "") saved.signature = answers.signature;
  if (answers.initials !== "") saved.initials = answers.initials;
  return saved;
}
