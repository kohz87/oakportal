import { endsWithTokens } from "./ends-with-tokens";
import { ENTITY_SUFFIX_EXPRESSIONS, TERMINAL_IGNORED_EXPRESSIONS } from "./name-check-rules";

// The longest ignored ending the words finish with is removed in place. Returns false when none matches.
// Longest first, so "... GROUP INTERNATIONAL" goes before "INTERNATIONAL" alone.
const EXPRESSIONS = [...ENTITY_SUFFIX_EXPRESSIONS, ...TERMINAL_IGNORED_EXPRESSIONS]
  .map((expression) => expression.split(" "))
  .sort((a, b) => b.length - a.length);

export function removeLongestTerminalExpression(tokens: string[]): boolean {
  for (const suffix of EXPRESSIONS) {
    if (!endsWithTokens(tokens, suffix)) continue;
    tokens.splice(tokens.length - suffix.length, suffix.length);
    return true;
  }
  return false;
}
