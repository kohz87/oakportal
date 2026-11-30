import { isIdNumberKey } from "@/lib/crypto/id-number/is-id-number-key";

// Agent answers get a stricter rule than isIdNumberKey: that one serves other callers and must stay narrow, but here a miss
// puts a person's ID into a draft. So digit suffixes (passport2), compounds (nricOfDirector) and "IC" keys all count.
const WORDS = /[A-Z]+(?![a-z])|[A-Z]?[a-z]+/g;
const SUBSTRINGS = ["nric", "passport", "identification", "identitycard"];
const WHOLE_WORDS = new Set(["fin", "ic"]);
const NUMBER_WORDS = new Set(["number", "no", "num"]);

// True for an answer key that names an ID number, bare (nric) or dotted (director.nric). A person fills these, so an agent
// may never supply them. "uen" is a company number, not a person's ID, so it is fine.
export function isPersonOnlyAnswerKey(key: string): boolean {
  if (isIdNumberKey(key) || isIdNumberKey(key.split(".").pop() ?? key)) return true;
  const words = (key.match(WORDS) ?? []).map((word) => word.toLowerCase());
  const letters = words.join("");
  if (SUBSTRINGS.some((part) => letters.includes(part))) return true;
  // Whole words only: "final" and "topic" must not match fin and ic.
  if (words.some((word) => WHOLE_WORDS.has(word))) return true;
  return words.some((word, i) => word === "ic" && NUMBER_WORDS.has(words[i + 1] ?? ""));
}
