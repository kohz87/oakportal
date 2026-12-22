import type { EditorState, Transaction } from "@tiptap/pm/state";
import { pieceRanges, type PieceRange } from "./piece-ranges";
import { putCursorIn } from "./put-cursor-in";

// Swaps a part of the template with the one before it (-1) or after it (1), and takes the cursor along. Null at the end of the list.
export function movePiece(state: EditorState, piece: PieceRange, by: -1 | 1): Transaction | null {
  const pieces = pieceRanges(state.doc);
  const other = pieces[pieces.findIndex((one) => one.from === piece.from) + by];
  if (!other) return null;
  const [first, second] = by < 0 ? [other, piece] : [piece, other];
  const swapped = state.doc.slice(second.from, second.to).content.append(state.doc.slice(first.from, first.to).content);
  const at = by < 0 ? first.from : first.from + (second.to - second.from);
  return putCursorIn(state.tr.replaceWith(first.from, second.to, swapped), at);
}
