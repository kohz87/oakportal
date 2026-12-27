import type { Node as ProseNode } from "@tiptap/pm/model";
import { blockText } from "@/lib/templates/block-text";
import { withoutOffSections } from "@/lib/templates/gone/without-off-sections";
import { LINK_CODE, PARTIAL_LINE } from "@/lib/templates/placeholder-token";
import { OAK_SIGNATURE } from "@/lib/templates/sections/oak-node-schemas";
import { OAK_SECTION } from "@/lib/templates/sections/oak-section-name";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// Where the first link to a section stands that keeps a text from being published (stray-links-problem.ts): its code, or the signature block it is in. Null when there is none.
export function strayLinkPlace(doc: ProseNode): { from: number; to: number; isBlock: boolean } | null {
  const json = doc.toJSON() as TiptapNode;
  const printed = new Set(withoutOffSections(json).content);
  let found: { from: number; to: number; isBlock: boolean } | null = null;
  doc.forEach((block, offset, index) => {
    if (found || !printed.has(json.content![index]!)) return;
    doc.nodesBetween(offset, offset + block.nodeSize, (node, pos, parent) => {
      if (found) return false;
      if (node.type.name === OAK_SIGNATURE && !String(node.attrs.role).matchAll(LINK_CODE).next().done) found = { from: pos, to: pos + node.nodeSize, isBlock: true };
      if (!node.isTextblock) return true;
      // One place for everything in a line that is not text, as the editor counts.
      const line = blockText(node.toJSON() as TiptapNode);
      if (node.type.name === "paragraph" && (parent === doc || parent?.type.name === OAK_SECTION) && PARTIAL_LINE.test(line.trim())) return false;
      const [code] = line.matchAll(LINK_CODE);
      if (code) found = { from: pos + 1 + code.index, to: pos + 1 + code.index + code[0].length, isBlock: false };
      return false;
    });
  });
  return found;
}
