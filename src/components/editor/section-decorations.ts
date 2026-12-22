import type { EditorState } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { OAK_REF } from "@/lib/templates/sections/oak-node-schemas";
import { sectionLabel } from "@/lib/templates/sections/section-label";
import { pieceRanges } from "./piece-ranges";
import { selectedPiece } from "./selected-piece";

// What the editor draws over the stored text: the section the cursor is in stands out, and each reference shows its section's name, or
// that the section was deleted.
export function sectionDecorations(state: EditorState): DecorationSet {
  const pieces = pieceRanges(state.doc);
  const names = new Map(pieces.flatMap(({ attrs }) => (attrs ? [[attrs.id, sectionLabel(attrs.title)] as const] : [])));
  const chosen = selectedPiece(state);
  const found = chosen?.attrs ? [Decoration.node(chosen.from, chosen.to, { class: "tpl-sec-on" })] : [];
  state.doc.descendants((node, pos) => {
    if (node.type.name !== OAK_REF) return;
    const name = names.get(String(node.attrs.sectionId));
    found.push(Decoration.node(pos, pos + node.nodeSize, name === undefined ? { "data-label": "deleted section", class: "tpl-ref-gone" } : { "data-label": name }));
  });
  return DecorationSet.create(state.doc, found);
}
