import { FIELD_TOKEN } from "@/lib/templates/placeholder-token";
import { OAK_FIELD, type FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// The blocks with every {{field}} in their text as a live field, bold and links kept. personOf says whose field it is, or null for a field of
// the whole document; a live field that is already there and belongs to nobody is asked about too. The nodes given are not changed.
export function tokensToFields(nodes: readonly TiptapNode[], personOf: (key: string) => FieldAttrs["person"]): TiptapNode[] {
  return nodes.flatMap((node): TiptapNode[] => {
    if (node.type === OAK_FIELD) {
      const attrs = node.attrs as FieldAttrs;
      return [attrs.person ? node : { ...node, attrs: { key: attrs.key, person: personOf(attrs.key) } }];
    }
    if (node.type !== "text" || node.text === undefined) return [node.content ? { ...node, content: tokensToFields(node.content, personOf) } : node];
    const { text } = node;
    const marks = node.marks ? { marks: node.marks } : {};
    const parts: TiptapNode[] = [];
    let last = 0;
    for (const match of text.matchAll(FIELD_TOKEN)) {
      if (match.index > last) parts.push({ ...node, text: text.slice(last, match.index) });
      parts.push({ type: OAK_FIELD, attrs: { key: match[1]!, person: personOf(match[1]!) }, ...marks });
      last = match.index + match[0].length;
    }
    if (last === 0) return [node];
    return last < text.length ? [...parts, { ...node, text: text.slice(last) }] : parts;
  });
}
