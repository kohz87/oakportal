// Singapore NRIC / FIN numbers (S, T, F, G or M, seven digits, a letter), also with spaces or dashes between the parts and
// glued to other text (NRIC_S1234567A.pdf). The same shape the Score and AI input checks use.
export const ID_NUMBER_SHAPE = /(?<!\d)[STFGM][ \t-]?\d{7}[ \t-]?[A-Z](?![A-Za-z0-9])/i;
