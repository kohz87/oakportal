import { COUNTRY_ALIASES } from "./country-aliases";
import { COUNTRY_CODES } from "./country-codes";
import { plainCountryText } from "./plain-country-text";
import { SENTROWEB_COUNTRIES } from "./sentroweb-countries";

const BY_NAME = new Map(SENTROWEB_COUNTRIES.map(([name]) => [plainCountryText(name), name]));
const BY_FLAG = new Map(SENTROWEB_COUNTRIES.flatMap(([name, code]) => (code ? [[code.toUpperCase(), name] as const] : [])));

// The option of Sentroweb's country list for a nationality as it was typed ("Singaporean", "SG", "Singapore"), or null when it is empty, unknown or could mean two countries. It never guesses.
export function toSentrowebCountry(text: string | null): string | null {
  const typed = text?.trim() ?? "";
  // A code counts only in capitals: "IN" is India, "in" is a word.
  if (/^[A-Z]{2}$/.test(typed) && BY_FLAG.has(typed)) return BY_FLAG.get(typed)!;
  if (/^[A-Z]{3}$/.test(typed) && Object.hasOwn(COUNTRY_CODES, typed)) return COUNTRY_CODES[typed]!;
  const plain = plainCountryText(typed);
  return BY_NAME.get(plain) ?? (Object.hasOwn(COUNTRY_ALIASES, plain) ? COUNTRY_ALIASES[plain]! : null);
}
