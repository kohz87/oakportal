import { ValidationError } from "@/lib/errors";

// Singapore NRIC / FIN numbers (S, T, F, G, M + 7 digits + letter). Never sent to Score.
// Also catches numbers glued to file-name text (NRIC_S1234567A.pdf, JohnTanS1234567A.pdf) and spaced forms (S 1234567 A).
const ID_NUMBER = /(?<!\d)[STFGM][ \t-]?\d{7}[ \t-]?[A-Z](?![A-Za-z0-9])/i;
// A Score secret pasted into content would leak it to the model.
const SECRET = /whsec_/i;

// Refuses text that carries an ID number or a secret. Callers pass each string value of a payload.
export function assertNoSensitiveText(value: string): void {
  if (ID_NUMBER.test(value) || SECRET.test(value)) {
    throw new ValidationError("Remove ID numbers and secrets from this content before it goes to Score.");
  }
}
