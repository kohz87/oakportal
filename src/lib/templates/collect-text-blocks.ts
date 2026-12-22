import { blockText } from "./block-text";
import { isOakInline } from "./sections/is-oak-inline";
import type { TiptapNode } from "./tiptap-types";

// The text of every block that holds inline content, so a token is never split across blocks.
export function collectTextBlocks(node: TiptapNode): string[] {
  const children = node.content ?? [];
  if (children.length === 0) return [];
  if (children.every((child) => child.type === "text" || child.type === "hardBreak" || isOakInline(child))) return [blockText(node)];
  return children.flatMap(collectTextBlocks);
}
