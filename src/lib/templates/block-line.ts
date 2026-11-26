import { blockText } from "./block-text";
import type { TiptapNode } from "./tiptap-types";

// The trimmed text of a paragraph, used to recognise whole-line tokens. Other blocks give "".
export function blockLine(node: TiptapNode): string {
  return node.type === "paragraph" ? blockText(node).trim() : "";
}
