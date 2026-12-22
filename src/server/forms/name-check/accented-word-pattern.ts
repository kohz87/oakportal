import { accentedLetterClass } from "./accented-letter-class";

// A pattern piece for a word in capitals, each letter also matching its accented forms.
export function accentedWordPattern(text: string): string {
  return [...text].map(accentedLetterClass).join("");
}
