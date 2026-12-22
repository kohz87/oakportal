import { OAK_FIELD } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// Every live field under a node, in the order they are read.
export function listFieldNodes(node: TiptapNode): TiptapNode[] {
  return node.type === OAK_FIELD ? [node] : (node.content ?? []).flatMap(listFieldNodes);
}
