import { isBlankBlock } from "@/lib/templates/is-blank-block";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";

// Whether the stored editor text of a section has anything in it.
export function holdsWording(contentJson: unknown): boolean {
  return isTiptapNode(contentJson) && !(contentJson.content ?? []).every(isBlankBlock);
}
