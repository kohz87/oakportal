import { textAlignOf } from "@/lib/templates/text-align-of";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// Whether a block's number stands in its own column at the left. In centred or right-aligned text it goes right before the words.
export function hangsNumber(node: TiptapNode): boolean {
  const align = textAlignOf(node);
  return align !== "center" && align !== "right";
}
