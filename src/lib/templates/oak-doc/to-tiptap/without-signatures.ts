import { OAK_SIGNATURE } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// The document without its signature blocks: they have no words of the Word file, only a line to sign on.
export function withoutSignatures(node: TiptapNode): TiptapNode {
  return node.content ? { ...node, content: node.content.filter((child) => child.type !== OAK_SIGNATURE).map(withoutSignatures) } : node;
}
