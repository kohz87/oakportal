// PDF text extraction often splits or glues an NRIC or FIN ("S 1234567 D", "S1234567-D", "NRICS1234567D"), which the
// standard mask misses. This catches those forms for the financial path; it may also hide a few look-alike codes.
const SPACED = /\b[STFGM][ \t-]?\d{7}[ \t-]?[A-Z]\b/gi;
const GLUED = /(?<=[A-Za-z0-9])[STFGM]\d{7}[A-Z](?![A-Za-z0-9])/gi;

export function maskSpacedIdNumbers(text: string): string {
  return text.replace(SPACED, "[ID]").replace(GLUED, "[ID]");
}
