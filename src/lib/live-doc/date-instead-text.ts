import { ACTIVATED_DAY, TYPED_FOR_IT } from "@/lib/templates/agreement/is-signing-words";
import type { EffectiveDateSaid } from "@/lib/templates/agreement/say-effective-date";

/** What Save puts in the place of a blank effective date: text says where it is from. forWords: also in the place of "the date of signing", as the agreement names a day. */
export type DateInstead = { text: string; forWords: boolean };

// Where the effective date comes from that stands in the place of an answer the agreement leaves no room for, without a full stop.
export function dateInsteadText({ value, says }: EffectiveDateSaid): string {
  if (says === TYPED_FOR_IT) return "This document was made with " + value;
  return (says === ACTIVATED_DAY ? "The agreement was activated on " : "The agreement has ") + value;
}
