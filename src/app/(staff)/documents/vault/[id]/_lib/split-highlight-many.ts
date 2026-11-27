import { splitHighlight, type TextPiece } from "./split-highlight";

// Splits text into pieces, marking every match of any of the terms (the values the AI read, or the search term).
export function splitHighlightMany(text: string, terms: readonly string[]): TextPiece[] {
  let pieces: TextPiece[] = [{ text, highlight: false }];
  for (const term of terms) {
    pieces = pieces.flatMap((piece) => (piece.highlight ? [piece] : splitHighlight(piece.text, term)));
  }
  return pieces;
}
