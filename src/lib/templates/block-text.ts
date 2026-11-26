import type { TiptapNode } from "./tiptap-types";

// The plain text under a node. A hard break counts as a newline.
export function blockText(node: TiptapNode): string {
  if (node.type === "text") return node.text ?? "";
  if (node.type === "hardBreak") return "\n";
  return (node.content ?? []).map(blockText).join("");
}
