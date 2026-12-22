import type { EditorState, Transaction } from "@tiptap/pm/state";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { PieceRange } from "./piece-ranges";
import { putCursorIn } from "./put-cursor-in";

// Puts other blocks in a section, whose settings stay. One step, so one undo takes it back. Throws when the editor cannot hold the blocks.
export function replacePieceContent(state: EditorState, piece: PieceRange, blocks: readonly TiptapNode[]): Transaction {
  const nodes = blocks.map((block) => state.schema.nodeFromJSON(block));
  for (const node of nodes) node.check();
  return putCursorIn(state.tr.replaceWith(piece.from + 1, piece.to - 1, nodes), piece.from);
}
