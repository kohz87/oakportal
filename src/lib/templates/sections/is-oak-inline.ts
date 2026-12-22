import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { OAK_FIELD, OAK_REF } from "./oak-node-schemas";

// True for the Oakportal nodes that sit inside a line of text.
export function isOakInline(node: TiptapNode): boolean {
  return node.type === OAK_REF || node.type === OAK_FIELD;
}
