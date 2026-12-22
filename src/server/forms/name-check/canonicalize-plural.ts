import { PLURAL_CANONICAL } from "./name-check-rules";

// A word with a known plural form read as its singular; any other word is unchanged.
export function canonicalizePlural(token: string): string {
  return PLURAL_CANONICAL[token] ?? token;
}
