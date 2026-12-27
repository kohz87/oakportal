import type { Node as ProseNode } from "@tiptap/pm/model";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// The stored form of a node of the editor in which each block of words, and each one-piece block, says where it stands in the editor (TiptapNode.at). from: where the content of the node starts.
export function tagPlaces(node: ProseNode, json: TiptapNode, from: number): TiptapNode {
  if (!json.content) return json;
  const content = [...json.content];
  node.forEach((child, offset, index) => {
    const inside = content[index];
    if (!inside || child.isInline) return;
    const at = from + offset;
    content[index] = child.isTextblock || child.isAtom ? { ...inside, at } : tagPlaces(child, inside, at + 1);
  });
  return { ...json, content };
}
