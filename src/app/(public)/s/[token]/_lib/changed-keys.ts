import type { SigningAnswers } from "./signing-model";

// The answers that differ from what is stored, by the names they are posted under. A removed picture counts.
export function changedKeys(answers: SigningAnswers, stored: SigningAnswers): string[] {
  const fields = Object.entries(answers.fields).flatMap(([id, value]) => (value !== (stored.fields[id] ?? "") ? ["field-" + id] : []));
  const pictures = (["signature", "initials"] as const).filter((kind) => answers[kind] !== stored[kind]);
  return [...fields, ...pictures];
}
