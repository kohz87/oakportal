import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// One section node as the editor writes it, from its id, its other attributes and its blocks.
export function makeSectionNode(id: string, body: { attrs: Omit<SectionAttrs, "id">; content: TiptapNode[] }): SectionNode {
  return { type: "oakSection", attrs: { id, ...body.attrs }, content: body.content };
}
