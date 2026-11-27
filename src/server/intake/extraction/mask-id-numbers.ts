// Masks ID numbers in text before it goes to the AI model. NRIC and FIN numbers (S, T, F, G or M, seven digits, a letter)
// are masked wherever they appear, in either case, also inside file names and with spaces or dashes between the parts. A passport number is masked only after a passport label, because a
// bare 6 to 9 character token would also match UENs, postal codes and SSIC codes. The label stays; the number becomes [ID].
const REDACTED = "[ID]";
const NRIC_OR_FIN = /(?<!\d)[STFGM][ \t-]?\d{7}[ \t-]?[A-Z](?![A-Za-z0-9])/gi;
const PASSPORT = /(passport(?:\s*(?:no\.?|number))?\s*[:#-]?\s*)([A-Z0-9]{6,9})\b/gi;

export function maskIdNumbers(text: string): string {
  return text
    .replace(NRIC_OR_FIN, REDACTED)
    .replace(PASSPORT, (match: string, label: string, token: string) => (/\d/.test(token) ? label + REDACTED : match));
}
