import type { EditorState, Transaction } from "@tiptap/pm/state";
import type { PieceRange } from "./piece-ranges";
import { putCursorIn } from "./put-cursor-in";

// Deletes a part of the template with its text. A template is never without a line, so the last one leaves an empty paragraph.
export function removePiece(state: EditorState, piece: PieceRange): Transaction {
  const whole = piece.from === 0 && piece.to === state.doc.content.size;
  const tr = whole ? state.tr.replaceWith(piece.from, piece.to, state.schema.nodes.paragraph!.create()) : state.tr.delete(piece.from, piece.to);
  return putCursorIn(tr, Math.min(piece.from, tr.doc.content.size - tr.doc.lastChild!.nodeSize));
}
