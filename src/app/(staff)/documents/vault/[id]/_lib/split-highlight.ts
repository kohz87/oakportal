export interface TextPiece {
  text: string;
  highlight: boolean;
}

// Splits text into pieces, marking each case-insensitive match of term. A blank term gives the text as one piece.
export function splitHighlight(text: string, term: string): TextPiece[] {
  const needle = term.trim().toLowerCase();
  const haystack = text.toLowerCase();
  if (needle.length === 0 || haystack.length !== text.length) return [{ text, highlight: false }];
  const pieces: TextPiece[] = [];
  let start = 0;
  let index = haystack.indexOf(needle);
  while (index !== -1) {
    if (index > start) pieces.push({ text: text.slice(start, index), highlight: false });
    pieces.push({ text: text.slice(index, index + needle.length), highlight: true });
    start = index + needle.length;
    index = haystack.indexOf(needle, start);
  }
  if (start < text.length) pieces.push({ text: text.slice(start), highlight: false });
  return pieces;
}
