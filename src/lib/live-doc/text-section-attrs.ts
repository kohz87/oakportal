import { listSections } from "@/lib/templates/sections/list-sections";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// The settings of the sections in a text, in order.
export function textSectionAttrs(doc: TiptapNode): SectionAttrs[] {
  return listSections(doc).map(({ attrs }) => attrs);
}
