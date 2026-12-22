import { OAK_SIGNATURE, type SignatureAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// These blocks of one section with an id on every signature block that has none: its number in the section, as the printed template counts them
// (placeSignatures). From then on the block keeps it, whatever is added or deleted around it. The same blocks give the same ids, so a document
// stored before blocks had ids reads alike each time. person says, on each, that nobody's {{#each}} wrote it when it does not say who.
export function nameSignatures(blocks: readonly TiptapNode[]): TiptapNode[] {
  const idsIn = (node: TiptapNode): string[] => (node.type === OAK_SIGNATURE ? [(node.attrs as SignatureAttrs).id ?? ""] : (node.content ?? []).flatMap(idsIn));
  const taken = new Set(blocks.flatMap(idsIn));
  let count = 0;
  const name = (node: TiptapNode): TiptapNode => {
    if (node.type !== OAK_SIGNATURE) return node.content ? { ...node, content: node.content.map(name) } : node;
    const { id, person = null, ...attrs } = node.attrs as SignatureAttrs;
    count += 1;
    if (id === undefined) while (taken.has(String(count))) count += 1;
    return { ...node, attrs: { ...attrs, id: id ?? String(count), person } };
  };
  return blocks.map(name);
}
