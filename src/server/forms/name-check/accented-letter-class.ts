import { ACCENTED_LETTERS, PLAIN_LETTERS } from "./register-accent-letters";

// A pattern piece that matches one capital letter or digit and, for a letter, also its accented forms (E also matches É and è). Used
// on a pattern for a case-blind match, so the plain letter is given once.
export function accentedLetterClass(char: string): string {
  const forms = [...ACCENTED_LETTERS].filter((_, i) => PLAIN_LETTERS[i]?.toUpperCase() === char);
  return forms.length === 0 ? char : "[" + char + forms.join("") + "]";
}
