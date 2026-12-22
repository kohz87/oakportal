import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { OAK_SECTION } from "./oak-node-schemas";
import type { SectionNode } from "./sectioned-doc-schema";

// True for a section of a checked document. The attributes were checked when it was saved (sectionedDocSchema).
export function isSectionNode(node: TiptapNode): node is SectionNode {
  return node.type === OAK_SECTION;
}
