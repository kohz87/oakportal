// The field that prints when an agreement takes effect.
export const EFFECTIVE_DATE_KEY = "agreement.effectiveDate";
// Where that value came from (say-effective-date.ts). Never printed: the page shows it beside the question.
export const EFFECTIVE_SAYS_KEY = "agreement.effectiveSays";
export const ON_SIGNING = "on signing";
export const ACTIVATED_DAY = "the day it was activated";
export const TYPED_FOR_IT = "typed for it";
// The answer in words. It reads well after "on", "from" and "with effect from", as a day does.
export const SIGNING_WORDS = "the date of signing";

// True when a value is the answer in words instead of a day, however its letters are written.
export function isSigningWords(value: string): boolean {
  return value.trim().toLowerCase() === SIGNING_WORDS;
}
