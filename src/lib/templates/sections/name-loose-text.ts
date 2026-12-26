import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { listPieces } from "./list-pieces";
import { newSectionAttrs } from "./new-section-attrs";
import { OAK_SECTION } from "./oak-section-name";
import type { SectionNode } from "./sectioned-doc-schema";

// Every part of a text as a section: what stands beside its sections becomes one that always prints, without a name, so that each part has one fixed place among the others. Its id is by its place.
export function nameLooseText(doc: TiptapNode): SectionNode[] {
  const pieces = listPieces(doc);
  const taken = new Set(pieces.flatMap(({ section }) => (section ? [section.attrs.id] : [])));
  return pieces.map(({ section, blocks }, at) => {
    let id = "text-" + (at + 1);
    while (!section && taken.has(id)) id += "x";
    return { type: OAK_SECTION, attrs: section?.attrs ?? newSectionAttrs(id, "", "required"), content: [...blocks] };
  });
}
