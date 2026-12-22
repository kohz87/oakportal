// The text for one reason code, or null for a code this page does not know (it is then not shown).
const REASON_CODE_TEXT: Readonly<Record<string, string>> = {
  RESTRICTED_OR_PROHIBITED_TERM: "The name contains a word that ACRA restricts or reviews.",
  IDENTICAL_AFTER_ACRA_NORMALIZATION: "The name matches an existing name once suffixes and common words are ignored.",
  CURATED_LEXICAL_FAMILY_MATCH: "The name closely resembles an existing name.",
  CHECK_TIMED_OUT: "The check did not finish in time.",
  CHECK_UNAVAILABLE: "The name register could not be reached.",
  TOO_MANY_NAMES: "So many registered names are close to this name that they could not all be checked.",
  NO_COMPARABLE_WORDS: "This name has only words that are ignored when names are compared, so it could not be checked.",
  RATE_LIMITED: "Too many checks. Try again in a minute.",
  NOT_CHECKED: "The name was not checked before submission.",
};

export function describeNameCheckReason(code: string): string | null {
  return Object.hasOwn(REASON_CODE_TEXT, code) ? (REASON_CODE_TEXT[code] ?? null) : null;
}
