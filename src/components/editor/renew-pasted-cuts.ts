import { Slice, type Node as ProseNode } from "@tiptap/pm/model";
import { renewCuts } from "@/lib/templates/block-look/renew-cuts";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// What is pasted, with other numbers for its tables that were cut in pieces than the document has: right after the table it was copied from, the copy would print as more rows of that one.
export function renewPastedCuts(slice: Slice, doc: ProseNode): Slice {
  let most = 0;
  let has = false;
  const cutOf = (node: ProseNode) => (node.type.name === "table" ? Number((node.attrs.look as { cut?: number } | null)?.cut ?? 0) : 0);
  doc.descendants((node) => void (most = Math.max(most, cutOf(node))));
  slice.content.descendants((node) => {
    most = Math.max(most, cutOf(node));
    has ||= cutOf(node) > 0;
  });
  if (!has) return slice;
  const { content, ...ends } = slice.toJSON() as { content: TiptapNode[] };
  return Slice.fromJSON(doc.type.schema, { ...ends, content: renewCuts(content, new Map(), () => ++most) });
}
