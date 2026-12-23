import type { PdfBox } from "./read-pdf-marks";

// One line that lies or stands, or a box: at is the middle of its thickness; all in points.
export type Stroke = { lies: boolean; at: number; from: number; to: number; thick: number };

// Pieces of one line may lie this far apart, along it and beside it: dots and dashes, and the corners of cells.
const APART = 5;
const BESIDE = 0.8;
// Anything shorter is a dot nobody would miss.
const SHORTEST = 3;

// The drawn lines of a page, each piece joined with those it goes on in: one program draws the line of a table cell by cell, the other as one.
export function joinStrokes(boxes: readonly PdfBox[]): Stroke[] {
  const pieces = boxes.map(({ left, top, right, bottom }): Stroke => {
    const lies = right - left >= bottom - top;
    return lies ? { lies, at: (top + bottom) / 2, from: left, to: right, thick: bottom - top } : { lies, at: (left + right) / 2, from: top, to: bottom, thick: right - left };
  });
  const joined: Stroke[] = [];
  for (const piece of pieces.sort((a, b) => a.from - b.from)) {
    const before = joined.find((one) => one.lies === piece.lies && Math.abs(one.at - piece.at) <= BESIDE && piece.from <= one.to + APART);
    if (!before) joined.push({ ...piece });
    else Object.assign(before, { to: Math.max(before.to, piece.to), thick: Math.max(before.thick, piece.thick) });
  }
  return joined.filter((one) => one.to - one.from >= SHORTEST);
}
