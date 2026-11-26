// Singapore NRIC / FIN numbers (S, T, F, G, M + 7 digits + letter), the same shape Score payloads are checked for.
export const NRIC_SHAPE = /\b[STFGM]\d{7}[A-Z]\b/i;
// JSON keys that hold an ID number. Their values are dropped.
export const ID_NUMBER_KEY = /identification_?number|id_?number|nric/i;
// What replaces an NRIC/FIN-shaped string.
export const NRIC_MASK = "[masked]";
