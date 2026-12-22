import type { EditorState } from "@tiptap/pm/state";
import { pieceRanges, type PieceRange } from "./piece-ranges";

// The part of the template the cursor is in: what the section list marks and its settings change.
export function selectedPiece(state: EditorState): PieceRange | null {
  const at = state.selection.from;
  return pieceRanges(state.doc).find((piece) => at < piece.to) ?? null;
}
