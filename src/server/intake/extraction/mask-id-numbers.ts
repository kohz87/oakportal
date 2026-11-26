// Masks ID numbers in text before it goes to the AI model. NRIC and FIN numbers (S, T, F, G or M, seven digits, a letter)
// are masked wherever they appear, in either case. A passport number is masked only after a passport label, because a
// bare 6 to 9 character token would also match UENs, postal codes and SSIC codes. The label stays; the number becomes [ID].
const REDACTED = "[ID]";
const NRIC_OR_FIN = /\b[STFGM]\d{7}[A-Z]\b/gi;
const PASSPORT = /(passport(?:\s*(?:no\.?|number))?\s*[:#-]?\s*)([A-Z0-9]{6,9})\b/gi;

export function maskIdNumbers(text: string): string {
  return text
    .replace(NRIC_OR_FIN, REDACTED)
    .replace(PASSPORT, (match: string, label: string, token: string) => (/\d/.test(token) ? label + REDACTED : match));
}
