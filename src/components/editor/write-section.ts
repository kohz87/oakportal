import type { EditorState, Transaction } from "@tiptap/pm/state";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { pieceRanges } from "./piece-ranges";
import { rowOfPiece } from "./row-of-piece";
import { sectionStep } from "./section-step";

// Puts other blocks in a section, whose settings stay, and chooses its row. more: those of the parts under its heading, by id, in the same step. Throws when the editor cannot hold the blocks. Null when
// one of them is not there.
export function writeSection(state: EditorState, id: string, blocks: readonly TiptapNode[], more: Readonly<Record<string, readonly TiptapNode[]>> = {}): Transaction | null {
  const all = new Map([[id, blocks], ...Object.entries(more)]);
  const pieces = pieceRanges(state.doc).filter(({ attrs }) => attrs && all.has(attrs.id));
  if (pieces.length !== all.size) return null;
  const tr = state.tr;
  for (const { attrs, from, to } of pieces.reverse()) {
    const nodes = all.get(attrs!.id)!.map((block) => state.schema.nodeFromJSON(block));
    for (const node of nodes) node.check();
    tr.replaceWith(from + 1, to - 1, nodes);
  }
  return sectionStep(tr, rowOfPiece(state.doc, id));
}
