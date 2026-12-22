import type { ExpandedBlock } from "./render-types";
import type { DocumentNumbers } from "./numbering/numbering-types";
import type { TiptapNode } from "./tiptap-types";

// The block that opens a part on paper, which carries its page break. A list that became clauses prints no element of its own, so its first clause does.
export function firstPrintedBlock(blocks: readonly ExpandedBlock[], numbers: DocumentNumbers): TiptapNode | undefined {
  let node: TiptapNode | undefined = blocks[0]?.node;
  while (node && numbers.clauseLists.has(node)) node = node.content?.[0];
  return node;
}
