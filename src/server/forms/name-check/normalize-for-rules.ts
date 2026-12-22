import { APOSTROPHE_PATTERN, NON_ALPHANUMERIC_PATTERN, SINGAPORE_POSSESSIVE_PATTERN, TERMINAL_DOMAIN_PATTERN } from "./name-check-rules";
import { normalizeCompanyName } from "./normalize-company-name";
import { removeDiacritics } from "./remove-diacritics";

// Upper case letters and digits only, single spaces between words. S'PORE reads as SINGAPORE, a domain ending (.COM) is dropped,
// "&" reads as AND, and an apostrophe joins its word (SOLUTION'S becomes SOLUTIONS).
export function normalizeForRules(value: string): string {
  return removeDiacritics(normalizeCompanyName(value))
    .toUpperCase()
    .replace(SINGAPORE_POSSESSIVE_PATTERN, "SINGAPORE")
    .replace(TERMINAL_DOMAIN_PATTERN, " ")
    .replace(/&/g, " AND ")
    .replace(APOSTROPHE_PATTERN, "")
    .replace(NON_ALPHANUMERIC_PATTERN, " ")
    .trim()
    .replace(/\s+/g, " ");
}
