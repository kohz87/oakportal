import type { TiptapNode } from "./tiptap-types";

const TEXT_ALIGN = new Set(["left", "center", "right", "justify"]);

// Inline style for a block's text alignment. Other values are ignored.
export function alignStyle(node: TiptapNode): string {
  const align = node.attrs?.textAlign;
  return typeof align === "string" && TEXT_ALIGN.has(align) ? ' style="text-align:' + align + '"' : "";
}
