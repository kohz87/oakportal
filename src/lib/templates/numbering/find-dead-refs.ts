import { DomUtils, parseDocument } from "htmlparser2";

const NOTE = /\[(deleted section|section not used: [^\]]*)\]/g;

// The references in a document's printed HTML that point to a section it does not have, each as the words shown in the text: "deleted section" or
// "section not used: Fees". Read from the words, because the editor keeps them and drops the mark around them; so a note a person
// removed or wrote over no longer counts.
export function findDeadRefs(html: string): string[] {
  return [...DomUtils.textContent(parseDocument(html)).matchAll(NOTE)].map((match) => match[1] ?? "");
}
