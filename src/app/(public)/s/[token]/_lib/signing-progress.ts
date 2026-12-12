import { isFieldDone } from "./is-field-done";
import { isFieldNeeded } from "./is-field-needed";
import type { SignField, SigningAnswers } from "./signing-model";

// How many of the fields the signer must act on are done ("2 of 5 done").
export function signingProgress(fields: SignField[], answers: SigningAnswers): { done: number; total: number } {
  const needed = fields.filter(isFieldNeeded);
  return { done: needed.filter((field) => isFieldDone(field, answers)).length, total: needed.length };
}
