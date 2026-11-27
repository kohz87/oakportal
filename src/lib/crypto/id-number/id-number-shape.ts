// Singapore NRIC / FIN numbers (S, T, F, G or M, seven digits, a letter), also with spaces or dashes between the parts and
// glued to other text (NRIC_S1234567A.pdf). The same shape the Score and AI input checks use.
// A passport number is recognised only after a passport label ("Passport No: X1234567"): a bare 6 to 9 character token would also match UENs, postal codes and SSIC codes.
export const PASSPORT_LABELLED_SHAPE = /(passport(?:\s*(?:no\.?|number))?\s*[:#-]?\s*)([A-Z0-9]{6,9})\b/i;
export const ID_NUMBER_SHAPE = /(?<!\d)[STFGM][ \t-]?\d{7}[ \t-]?[A-Z](?![A-Za-z0-9])/i;
