import { ACTIVATED_DAY, TYPED_FOR_IT } from "@/lib/templates/agreement/is-signing-words";
import type { EffectiveDateSaid } from "@/lib/templates/agreement/say-effective-date";

/** What a draft printed last as its effective date ("" for an open question), and what it shows now. */
export type EffectiveDateChange = { was: string; now: string; says: EffectiveDateSaid["says"] };

// Why a draft shows another effective date than it printed last, in one sentence.
export function effectiveDateChangeText({ was, now, says }: EffectiveDateChange): string {
  if (now === "") return "This draft printed " + was + " as the effective date, which its agreement does not give.";
  const from = says === ACTIVATED_DAY ? "the day the agreement was activated" : says === TYPED_FOR_IT ? "as it was typed for this document" : "as its agreement says";
  return (was === "" ? "This draft had no effective date and now shows " : "This draft printed " + was + " as the effective date and now shows ") + now + ", " + from + ".";
}
