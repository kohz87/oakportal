import { isOakInline } from "./sections/is-oak-inline";
import type { TiptapNode } from "./tiptap-types";

// The plain text under a node. A hard break counts as a newline; a live field or a reference as one object character, so the text on
// either side of it never joins into a token.
export function blockText(node: TiptapNode): string {
  if (node.type === "text") return node.text ?? "";
  if (node.type === "hardBreak") return "\n";
  if (isOakInline(node)) return "\uFFFC";
  return (node.content ?? []).map(blockText).join("");
}
