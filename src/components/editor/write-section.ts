import type { EditorState, Transaction } from "@tiptap/pm/state";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { pieceRanges } from "./piece-ranges";
import { sectionStep } from "./section-step";

// Puts other blocks in a section, whose settings stay, and chooses it. Throws when the editor cannot hold the blocks. Null when the section is not there.
export function writeSection(state: EditorState, id: string, blocks: readonly TiptapNode[]): Transaction | null {
  const piece = pieceRanges(state.doc).find((one) => one.attrs?.id === id);
  if (!piece) return null;
  const nodes = blocks.map((block) => state.schema.nodeFromJSON(block));
  for (const node of nodes) node.check();
  return sectionStep(state.tr.replaceWith(piece.from + 1, piece.to - 1, nodes), id);
}
