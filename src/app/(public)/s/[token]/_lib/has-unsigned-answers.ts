import type { SigningAnswers } from "./signing-model";

// Whether the signer has answered anything since the page loaded. Drives the leave warning.
export function hasUnsignedAnswers(answers: SigningAnswers, initial: SigningAnswers): boolean {
  if (answers.signature !== "" && answers.signature !== initial.signature) return true;
  if (answers.initials !== "" && answers.initials !== initial.initials) return true;
  return Object.entries(answers.fields).some(([id, value]) => value !== (initial.fields[id] ?? ""));
}
