import { ACTIVATED_DAY, isSigningWords, ON_SIGNING, SIGNING_WORDS, TYPED_FOR_IT } from "./is-signing-words";

/** What can give a document its effective date, as it prints, "" for none. typed: by a person for this document. agreed: the agreement's own effective date. activated: the day it was activated. */
export type EffectiveDateSources = { typed: string; agreed: string; activated: string };
/** says: where the value came from. Without a value, what the agreement says. */
export type EffectiveDateSaid = { value: string; says: typeof TYPED_FOR_IT | typeof ACTIVATED_DAY | typeof ON_SIGNING | "" };

// The effective date of a document, and who gave it. What a person typed for it wins, but "the date of signing" only while the agreement names no day; then the agreement's own date, then the day
// it was activated. Nothing else ever prints: without any of them the question stays open.
export function sayEffectiveDate({ typed, agreed, activated }: EffectiveDateSources): EffectiveDateSaid {
  const isWords = isSigningWords(typed);
  if (typed.trim() !== "" && !(isWords && agreed !== "")) return { value: isWords ? SIGNING_WORDS : typed, says: TYPED_FOR_IT };
  if (agreed !== "") return { value: agreed, says: "" };
  return activated !== "" ? { value: activated, says: ACTIVATED_DAY } : { value: "", says: ON_SIGNING };
}
