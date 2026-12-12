import { changedKeys } from "./changed-keys";
import type { SigningAnswers } from "./signing-model";

// The body of one draft save: only what this page changed since its last confirmed save, so it never puts its older copy of
// other answers over a newer one saved elsewhere. "again" names answers of a save that failed, which the server may or may not
// hold. A removed picture is sent as an empty value.
export function draftFormBody(answers: SigningAnswers, saved: SigningAnswers, revision: number, again: Iterable<string> = []): URLSearchParams {
  const body = new URLSearchParams();
  body.set("revision", String(revision));
  for (const key of new Set([...changedKeys(answers, saved), ...again])) {
    body.set(key, key === "signature" || key === "initials" ? answers[key] : (answers.fields[key.slice("field-".length)] ?? ""));
  }
  return body;
}
