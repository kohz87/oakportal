import type { Node as ProseNode } from "@tiptap/pm/model";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { groupParts } from "@/lib/templates/sections/parts/group-parts";
import { pieceRanges, type PieceRange } from "./piece-ranges";

export type SectionPiece = PieceRange & { attrs: SectionAttrs };

// The rows of the list of sections: each section with the parts that stand under its heading (group-parts.ts), as they are in the editor.
export function pieceRows(doc: ProseNode): [SectionPiece, ...SectionPiece[]][] {
  return groupParts(pieceRanges(doc).filter((one): one is SectionPiece => one.attrs !== null), ({ attrs }) => attrs);
}
