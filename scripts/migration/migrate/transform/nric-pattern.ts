// Singapore NRIC / FIN numbers (S, T, F, G, M + 7 digits + letter), the same shape Score payloads are checked for.
export const NRIC_SHAPE = /\b[STFGM]\d{7}[A-Z]\b/i;
