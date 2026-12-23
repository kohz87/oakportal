import { letterRule } from "@/lib/templates/letter/letter-rule";
import { stampLetter } from "@/lib/templates/letter/stamp-letter";
import { tidyLetter } from "@/lib/templates/letter/tidy-letter";
import type { LiveDocument } from "./live-document";

// A changed live document as it is stored: its fonts and sizes print by the rule (letter-rule.ts) of the document it was made from, whatever was sent.
export function stampLiveLetter(before: LiveDocument, after: LiveDocument): LiveDocument {
  const { doc, state } = tidyLetter(after);
  return { doc: stampLetter(doc, letterRule(before.doc, before), { doc, state }), state };
}
