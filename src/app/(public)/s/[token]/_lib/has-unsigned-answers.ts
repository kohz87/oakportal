import type { SigningAnswers } from "./signing-model";

// Whether the answers differ from what is stored. Removing a stored picture counts. Drives saving and the leave warning.
export function hasUnsignedAnswers(answers: SigningAnswers, stored: SigningAnswers): boolean {
  if (answers.signature !== stored.signature || answers.initials !== stored.initials) return true;
  return Object.entries(answers.fields).some(([id, value]) => value !== (stored.fields[id] ?? ""));
}
