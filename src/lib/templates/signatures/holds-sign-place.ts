import { blockText } from "@/lib/templates/block-text";
import { OAK_SIGNATURE } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// Whether somebody signs in this part of a text: a signature block stands in it, or a line typed to sign on ("________ Name", "Signature: ____"). A blank inside a sentence is none.
export function holdsSignPlace(node: TiptapNode): boolean {
  if (node.type === OAK_SIGNATURE) return true;
  if (node.type === "paragraph" || node.type === "heading") return blockText(node).split("\n").some((line) => /^\s*(sign[^_]{0,20})?_{4,}/i.test(line));
  return (node.content ?? []).some(holdsSignPlace);
}
