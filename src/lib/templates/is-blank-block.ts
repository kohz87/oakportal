import { blockText } from "./block-text";
import type { TiptapNode } from "./tiptap-types";

// True for an empty paragraph.
export function isBlankBlock(node: TiptapNode): boolean {
  return node.type === "paragraph" && blockText(node).trim() === "";
}
