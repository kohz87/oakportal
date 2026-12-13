import type { SigningAnswers } from "./signing-model";

// The shape kept in this tab's session storage: the same keys the old page used, so answers it saved are still restored.
// The revision says which server save the answers are based on, so a newer draft on the server wins over this copy.
// "changed" names what this page changed since its last confirmed save.
export function answersToSaved(answers: SigningAnswers, revision = 0, changed?: readonly string[]): Record<string, string> {
  const saved: Record<string, string> = {};
  if (revision > 0) {
    saved.revision = String(revision);
    if (changed) saved.changed = changed.join(",");
  }
  for (const [id, value] of Object.entries(answers.fields)) saved["field-" + id] = value;
  if (answers.signature !== "") saved.signature = answers.signature;
  if (answers.initials !== "") saved.initials = answers.initials;
  return saved;
}
