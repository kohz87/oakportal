import { isBlankBlock } from "./is-blank-block";
import { isSectionNode } from "./sections/is-section-node";
import type { TiptapNode } from "./tiptap-types";

// Whether a text has anything in it that prints: words, a field, a block. Empty lines, also in sections, are nothing.
export function hasWords(doc: TiptapNode): boolean {
  return (doc.content ?? []).some((node) => (isSectionNode(node) ? hasWords(node) : !isBlankBlock(node)));
}
