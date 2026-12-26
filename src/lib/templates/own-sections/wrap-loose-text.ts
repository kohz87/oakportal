import { isBlankBlock } from "@/lib/templates/is-blank-block";
import { findOpenRepeat } from "@/lib/templates/sections/find-open-repeat";
import { listPieces } from "@/lib/templates/sections/list-pieces";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { OAK_SECTION } from "@/lib/templates/sections/oak-section-name";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import { titleOfText } from "@/lib/templates/sections/title-of-text";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// A template whose text is all in sections: text that stood outside them always printed, so it is a section that is always on, named after what it says (title-of-text.ts). Empty lines join the always-on
// section above them. The paper stays the same. The text of a template without any words is no section: it is still empty.
export function wrapLooseText(doc: TiptapNode, makeId: () => string): TiptapNode {
  const pieces = listPieces(doc);
  if (pieces.every(({ section }) => section)) return doc;
  if (pieces.length === 1 && pieces[0]!.blocks.every(isBlankBlock)) return doc;
  const content: SectionNode[] = [];
  for (const { section, blocks } of pieces) {
    const last = content.at(-1);
    if (section) content.push(section);
    else if (blocks.every(isBlankBlock) && last && last.attrs.use === "required" && last.attrs.repeat === null && findOpenRepeat({ type: "doc", content: [...(last.content ?? [])] }) === null) content[content.length - 1] = { ...last, content: [...(last.content ?? []), ...blocks] };
    else content.push({ type: OAK_SECTION, attrs: newSectionAttrs(makeId(), pieces.length === 1 ? "Main text" : titleOfText(blocks) || (blocks.every(isBlankBlock) ? "Empty line" : "Text"), "required"), content: [...blocks] });
  }
  return { ...doc, content };
}
