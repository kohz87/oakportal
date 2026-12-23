import { OAK_TAB } from "@/lib/templates/tabs/tab-html";
import { blockText } from "./block-text";
import { isOakInline } from "./sections/is-oak-inline";
import { OAK_SIGNATURE } from "./sections/oak-node-schemas";
import type { TiptapNode } from "./tiptap-types";

// The text of every block that holds inline content, so a token is never split across blocks. What a
// signature block says the person signs as counts as one: it may hold fields too.
export function collectTextBlocks(node: TiptapNode): string[] {
  if (node.type === OAK_SIGNATURE) return typeof node.attrs?.role === "string" ? [node.attrs.role] : [];
  const children = node.content ?? [];
  if (children.length === 0) return [];
  if (children.every((child) => child.type === "text" || ["hardBreak", OAK_TAB].includes(child.type) || isOakInline(child))) return [blockText(node)];
  return children.flatMap(collectTextBlocks);
}
