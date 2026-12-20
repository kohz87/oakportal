import { ValidationError } from "@/lib/errors";

// Refuses a new answer key that is malformed, already used by another question, or changed while answers are stored under
// the current key. The same key is always allowed.
export function assertFieldKeyChange(input: { current: string; next: string; takenKeys: readonly string[]; hasAnswers: boolean }): void {
  if (input.next === input.current) return;
  const refuse = (message: string) => {
    throw new ValidationError(message, { key: [message] });
  };
  if (!/^[a-z0-9_]{1,64}$/.test(input.next)) refuse("Use lower case letters, figures and underscores, up to 64 characters.");
  if (input.takenKeys.includes(input.next)) refuse("Another question already uses that key.");
  if (input.hasAnswers) refuse("Answers are already stored under this key. It cannot change while the form has responses or saved drafts.");
}
