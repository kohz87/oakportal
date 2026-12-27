import type { Node as ProseNode } from "@tiptap/pm/model";
import { FIELD_TOKEN } from "@/lib/templates/placeholder-token";

// Where a field stands in the words of a text, first to last.
export function fieldTokens(doc: ProseNode, key: string): { from: number; to: number; node: ProseNode }[] {
  const found: { from: number; to: number; node: ProseNode }[] = [];
  doc.descendants((node, pos) => {
    if (!node.isText) return;
    for (const match of node.text!.matchAll(FIELD_TOKEN)) if (match[1] === key) found.push({ from: pos + match.index, to: pos + match.index + match[0].length, node });
  });
  return found;
}
