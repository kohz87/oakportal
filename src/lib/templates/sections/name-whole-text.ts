import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { cutAtSignatures } from "./cut-at-signatures";
import { nameLooseText } from "./name-loose-text";
import { newSectionAttrs } from "./new-section-attrs";
import { OAK_SECTION } from "./oak-section-name";
import type { SectionNode } from "./sectioned-doc-schema";
import { SIGNED_TEXT_ID } from "./signed-text-id";

// The parts of a text as sections (nameLooseText). isCut: the document has a section above its signatures, so a text without sections is two parts, also when its signatures were typed or deleted meanwhile:
// the two are then all of it and an empty line, and no word is lost.
export function nameWholeText(doc: TiptapNode, isCut: boolean): SectionNode[] {
  const parts = nameLooseText(doc);
  const [whole] = parts;
  if (!isCut || !whole || parts.length > 1 || whole.attrs.id !== "text-1" || doc.content?.[0]?.type === OAK_SECTION) return parts;
  const blocks = whole.content ?? [];
  const at = cutAtSignatures(blocks) ?? blocks.length;
  const signed = blocks.slice(at);
  return [
    { ...whole, content: blocks.slice(0, at) },
    { type: OAK_SECTION, attrs: newSectionAttrs(SIGNED_TEXT_ID, "", "required"), content: signed.length > 0 ? signed : [{ type: "paragraph" }] },
  ];
}
