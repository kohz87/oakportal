import { TERMINAL_ALIASES } from "./name-check-rules";
import { canonicalizePlural } from "./canonicalize-plural";
import { normalizeForRules } from "./normalize-for-rules";
import { removeLongestTerminalExpression } from "./remove-longest-terminal-expression";
import { removeSingaporeWords } from "./remove-singapore-words";
import { tokenizeName } from "./tokenize-name";

export interface CanonicalCompanyName {
  normalized: string;
  /** The words after the ignored endings are gone, with plurals read as singulars. Used to find similar names. */
  structuralTokens: string[];
  /** The structural words joined with no spaces. Two names with the same key are identical. */
  identicalKey: string;
}

// The form the registry compares names in: THE at the start, SINGAPORE anywhere, and the ignored endings removed again and again.
// A confirmed short form (SG, INTL, CORP, CO) is read as its full word only while it is the last word.
export function canonicalizeCompanyName(value: string): CanonicalCompanyName {
  const normalized = normalizeForRules(value);
  const tokens = tokenizeName(normalized);
  if (tokens[0] === "THE") tokens.shift();
  removeSingaporeWords(tokens);
  while (tokens.length > 0) {
    const last = tokens.length - 1;
    const alias = TERMINAL_ALIASES[tokens[last] ?? ""];
    if (alias) tokens[last] = alias;
    if (!removeLongestTerminalExpression(tokens)) break;
  }
  const structuralTokens = tokens.map(canonicalizePlural);
  return { normalized, structuralTokens, identicalKey: structuralTokens.join("") };
}
