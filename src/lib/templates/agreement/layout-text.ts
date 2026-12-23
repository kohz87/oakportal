import { OAK_TAB } from "@/lib/templates/tabs/tab-html";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// The words under a node of an agreement block's layout. Not blockText: that one knows the Oakportal nodes, whose schemas need this file, and a
// layout holds none of them.
export function layoutText(node: TiptapNode): string {
  if (node.type === "text") return node.text ?? "";
  if (node.type === OAK_TAB) return "\t";
  return node.type === "hardBreak" ? "\n" : (node.content ?? []).map(layoutText).join("");
}
