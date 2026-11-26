import { ValidationError } from "@/lib/errors";

// Singapore NRIC / FIN numbers (S, T, F, G, M + 7 digits + letter). Never sent to Score.
const ID_NUMBER = /\b[STFGM]\d{7}[A-Z]\b/i;
// A Score secret pasted into content would leak it to the model.
const SECRET = /whsec_/i;

// Refuses text that carries an ID number or a secret. Callers pass each string value of a payload.
export function assertNoSensitiveText(value: string): void {
  if (ID_NUMBER.test(value) || SECRET.test(value)) {
    throw new ValidationError("Remove ID numbers and secrets from this content before it goes to Score.");
  }
}
