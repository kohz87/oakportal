import type { Node as ProseNode } from "@tiptap/pm/model";
import { OAK_SECTION, type SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";

// A part of the template in the editor: a section, or a run of blocks outside any section (attrs is null). from and to are positions
// around it.
export type PieceRange = { attrs: SectionAttrs | null; from: number; to: number };

// The top level of the editor's document in order, as listPieces gives it for the stored JSON.
export function pieceRanges(doc: ProseNode): PieceRange[] {
  const pieces: PieceRange[] = [];
  doc.forEach((node, offset) => {
    const last = pieces.at(-1);
    const to = offset + node.nodeSize;
    if (node.type.name === OAK_SECTION) pieces.push({ attrs: node.attrs as SectionAttrs, from: offset, to });
    else if (last && !last.attrs) last.to = to;
    else pieces.push({ attrs: null, from: offset, to });
  });
  return pieces;
}
