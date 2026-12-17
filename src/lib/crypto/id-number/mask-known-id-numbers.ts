import { maskIdNumber } from "./mask-id-number";

// Masks each word that starts with the stored first character and ends with the stored last four of a number on record, so a number
// whose shape gives nothing away (a passport number printed without its label) is masked too. A masked value is not matched again.
// Display only: never save the result over a stored value.
export function maskKnownIdNumbers(text: string, known: readonly { prefix: string; last4: string }[]): string {
  if (known.length === 0) return text;
  const ends = new Set(known.map(({ prefix, last4 }) => (prefix + "|" + last4).toUpperCase()));
  return text.replace(/[A-Za-z0-9]{6,}/g, (word) => {
    const prefix = word.slice(0, 1);
    const last4 = word.slice(-4);
    return /\d/.test(word) && ends.has((prefix + "|" + last4).toUpperCase()) ? (maskIdNumber(prefix, last4, true) ?? word) : word;
  });
}
