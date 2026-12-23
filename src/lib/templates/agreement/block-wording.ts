import type { AgreementPrints } from "@/lib/templates/sections/agreement-attrs-schema";
import { layoutWords } from "./layout-words";

// The fixed words of an agreement block while somebody edits them. base is the block as it was when its boxes were made, texts what each box holds now,
// and prints the block with those texts.
export type BlockWording = { base: AgreementPrints; texts: string[]; prints: AgreementPrints };

// The wording with new text in one box. Without a change, the boxes of a block. A box that is emptied keeps its place, though its word is gone from the block, so the boxes after it stay where they
// are and so does the keyboard.
export function blockWording(from: AgreementPrints | BlockWording, change?: { index: number; text: string }): BlockWording {
  const { base, texts: before } = "base" in from ? from : { base: from, texts: layoutWords(from).words };
  const texts = change ? before.map((text, index) => (index === change.index ? change.text.replace(/[{}]/g, "") : text)) : before;
  const { words } = layoutWords(base);
  // From the last one back: a word that goes moves only the numbers of those after it.
  const prints = texts.reduceRight((made, text, index) => (text === words[index] ? made : layoutWords(made, { index, text }).prints), base);
  return { base, texts, prints };
}
