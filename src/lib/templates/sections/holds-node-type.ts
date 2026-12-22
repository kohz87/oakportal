import type { TiptapNode } from "@/lib/templates/tiptap-types";

// True when a node of this type sits in the text.
export function holdsNodeType(node: TiptapNode, type: string): boolean {
  return node.type === type || (node.content ?? []).some((child) => holdsNodeType(child, type));
}
