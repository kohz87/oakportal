import { OAK_SIGNATURE } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// Every signature block under a node, in the order they are read.
export function listSignatureNodes(node: TiptapNode): TiptapNode[] {
  return node.type === OAK_SIGNATURE ? [node] : (node.content ?? []).flatMap(listSignatureNodes);
}
