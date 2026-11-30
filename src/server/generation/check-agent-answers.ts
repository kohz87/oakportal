import { ValidationError } from "@/lib/errors";
import { assertNoSensitiveText } from "@/lib/score/assert-no-sensitive-text";
import { isPersonOnlyAnswerKey } from "./is-person-only-answer-key";

const PASSPORT_LIKE = /(?<![A-Za-z0-9])[A-Z]{1,2}\d{6,9}(?![A-Za-z0-9])/i;

// Refuses agent answers before anything is written: keys the template does not ask for, ID-number keys (a person fills
// those, whatever the template says), and values that carry an ID number or a secret. Pure, so it runs on the input alone.
export function checkAgentAnswers(neededKeys: readonly string[], answers: Readonly<Record<string, string>>): void {
  const needed = new Set(neededKeys);
  const keys = Object.keys(answers);
  const unknown = keys.filter((key) => !needed.has(key));
  if (unknown.length > 0) {
    throw new ValidationError("This template has no field " + unknown[0] + ".", { answers: ["Remove the fields the template does not ask for."] });
  }
  const personOnly = keys.filter(isPersonOnlyAnswerKey);
  if (personOnly.length > 0) {
    throw new ValidationError("A person fills ID numbers. Leave out: " + personOnly.join(", ") + ".", { answers: ["A person fills ID numbers."] });
  }
  for (const value of Object.values(answers)) {
    assertNoSensitiveText(value, "Remove ID numbers and secrets from these answers. A person fills ID numbers.");
    // Passport-style numbers are not NRIC-shaped, so the shared check misses them; agents never need to write one.
    if (PASSPORT_LIKE.test(value)) throw new ValidationError("Remove ID numbers from these answers. A person fills ID numbers.");
  }
}
