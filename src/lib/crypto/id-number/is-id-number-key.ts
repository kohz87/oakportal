// True when a JSON key names an ID number (identificationNumber, identification_number, idNumber, id_no, nric, fin, passport,
// passportNumber and the like). The key is split into whole words (camelCase, snake_case, kebab-case) and matched word by word,
// so "validNumber" and "bidNumber" never match. Keys that only describe the number (idNumberLast4, idNumberMasked, idNumberHash)
// are not ID number keys: they hold a mask or a digest, not the number.
const WORDS = /[A-Z]+(?![a-z])|[A-Z]?[a-z]+|\d+/g;
const NUMBER_WORDS = new Set(["number", "no", "num"]);
const ID_WORDS = new Set(["identification", "identity", "id"]);
const SINGLE_WORDS = new Set(["nric", "fin", "passport"]);
const DESCRIBING_WORDS = new Set(["last", "prefix", "masked", "mask", "hash", "encrypted", "has", "is", "count", "type", "kind", "label"]);

export function isIdNumberKey(key: string): boolean {
  const words = (key.match(WORDS) ?? []).map((word) => word.toLowerCase());
  if (words.length === 0 || words.some((word) => DESCRIBING_WORDS.has(word))) return false;
  return words.some((word, i) => {
    const next = words[i + 1];
    if (ID_WORDS.has(word)) return next !== undefined && NUMBER_WORDS.has(next);
    if (SINGLE_WORDS.has(word)) return next === undefined || NUMBER_WORDS.has(next) || ID_WORDS.has(next);
    return false;
  });
}
