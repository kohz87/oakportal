import type { EditorState } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { OAK_REF } from "@/lib/templates/sections/oak-node-schemas";
import { sectionLabel } from "@/lib/templates/sections/section-label";
import { numberDecorations } from "./number-decorations";
import { pieceRanges } from "./piece-ranges";
import { selectedPiece } from "./selected-piece";

// What the editor draws over the stored text: the section the cursor is in stands out, one that starts a new page says so, numbered sections show
// their numbers, and each reference shows its section's number, else its name, or that the section was deleted.
export function sectionDecorations(state: EditorState): DecorationSet {
  const pieces = pieceRanges(state.doc);
  const names = new Map(pieces.flatMap(({ attrs }) => (attrs ? [[attrs.id, sectionLabel(attrs.title)] as const] : [])));
  const chosen = selectedPiece(state);
  const numbers = numberDecorations(state.doc);
  const found = [...numbers.decorations];
  if (chosen?.attrs) found.push(Decoration.node(chosen.from, chosen.to, { class: "tpl-sec-on" }));
  for (const { attrs, from, to } of pieces) if (attrs?.pageBreakBefore) found.push(Decoration.node(from, to, { class: "tpl-sec-page" }));
  state.doc.descendants((node, pos) => {
    if (node.type.name !== OAK_REF) return;
    const id = String(node.attrs.sectionId);
    const name = names.get(id);
    const number = numbers.sections.get(id);
    found.push(Decoration.node(pos, pos + node.nodeSize, name === undefined ? { "data-label": "deleted section", class: "tpl-ref-gone" } : number ? { "data-label": number, title: name } : { "data-label": name }));
  });
  return DecorationSet.create(state.doc, found);
}
