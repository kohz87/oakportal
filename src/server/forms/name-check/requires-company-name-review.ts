import { REVIEW_REQUIRED_TOKENS } from "./name-check-rules";
import { normalizeForRules } from "./normalize-for-rules";
import { tokenizeName } from "./tokenize-name";

// True when the name holds a word that needs a manual review (the register is not searched for such a name).
export function requiresCompanyNameReview(value: string): boolean {
  return tokenizeName(normalizeForRules(value)).some((token) => REVIEW_REQUIRED_TOKENS.has(token));
}
