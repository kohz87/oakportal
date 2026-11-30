import { ValidationError } from "@/lib/errors";

// Singapore NRIC / FIN numbers (S, T, F, G, M + 7 digits + letter). Never sent to Score.
// Also catches numbers glued to file-name text (NRIC_S1234567A.pdf, JohnTanS1234567A.pdf) and spaced forms (S 1234567 A).
const ID_NUMBER = /(?<!\d)[STFGM][ \t-]?\d{7}[ \t-]?[A-Z](?![A-Za-z0-9])/i;
// A Score secret pasted into content would leak it to the model.
const SECRET = /whsec_/i;

// Refuses text that carries an ID number or a secret. Callers pass each string value of a payload. The message says where
// the text was going, because email does not go to Score.
export function assertNoSensitiveText(
  value: string,
  message = "Remove ID numbers and secrets from this content before it goes to Score.",
  // A server-generated id is not person-written text; a random one can look like an ID number by chance, so only the
  // secret check applies to it.
  options: { skipIdNumber?: boolean } = {},
): void {
  if ((!options.skipIdNumber && ID_NUMBER.test(value)) || SECRET.test(value)) {
    throw new ValidationError(message);
  }
}
