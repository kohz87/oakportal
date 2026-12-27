import { blockText } from "@/lib/templates/block-text";
import { isBlankBlock } from "@/lib/templates/is-blank-block";
import { splitHeading } from "@/lib/templates/library/split-heading";
import type { SectionNode } from "../sectioned-doc-schema";

// Whether a section only leads to what comes after it: it is a heading alone, or ends in words such as "the following person:".
export function leadsOn({ attrs, content = [] }: SectionNode): boolean {
  const said = content.filter((block) => !isBlankBlock(block));
  if (said.length === 1 && splitHeading([...said, { type: "paragraph", content: [{ type: "text", text: "-" }] }], attrs.title).header !== null) return true;
  return said.length > 0 && /[:–—]$/.test(blockText(said.at(-1)!).trim());
}
