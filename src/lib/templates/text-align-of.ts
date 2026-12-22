import type { TiptapNode } from "./tiptap-types";

const TEXT_ALIGN = new Set(["left", "center", "right", "justify"]);

// A block's text alignment, or null. Other values are ignored.
export function textAlignOf(node: TiptapNode): string | null {
  const align = node.attrs?.textAlign;
  return typeof align === "string" && TEXT_ALIGN.has(align) ? align : null;
}
