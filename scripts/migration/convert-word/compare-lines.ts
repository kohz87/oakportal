import type { PdfLines } from "./read-pdf-lines";

// How far, in millimetres, a line may stand from its place in the Word print and still count as the same: about half a line of 10 pt. LibreOffice and Chrome share the
// space of a tall line out in ways of their own, which alone moves a line by up to 1.5 mm.
export const SHIFT_TOLERANCE_MM = 2;

// shiftMm: the furthest a line that is on the same page of both has moved, along or down the page. differ: how many lines moved further than the tolerance, are on
// another page, or hold other words (they broke at another word, or are in one print only).
export type PrintComparison = { wordPages: number; madePages: number; lines: number; shiftMm: number; differ: number };

// Compares two prints line by line: pairs the lines with the same words, in order, and measures how far each has moved.
export function compareLines(word: PdfLines, made: PdfLines): PrintComparison {
  // The same words are the same line, however the two programs write spaces and bullets.
  const wordsOf = (text: string) => text.normalize("NFKC").replace(/[\s\u00ad\u200b]/g, "").replace(/^[•●▪◦‣·\uf0b7\uf0a7]/, "");
  const [before, after] = [word.lines.map((line) => wordsOf(line.text)), made.lines.map((line) => wordsOf(line.text))];
  // same[i][j]: how many lines can be paired from line i of the one and line j of the other on.
  const same = Array.from({ length: before.length + 1 }, () => new Uint32Array(after.length + 1));
  for (let i = before.length - 1; i >= 0; i--) for (let j = after.length - 1; j >= 0; j--) same[i]![j] = before[i] === after[j] ? same[i + 1]![j + 1]! + 1 : Math.max(same[i + 1]![j]!, same[i]![j + 1]!);
  let [i, j, paired, moved, shiftMm] = [0, 0, 0, 0, 0];
  while (i < before.length && j < after.length) {
    if (before[i] !== after[j]) {
      if (same[i + 1]![j]! >= same[i]![j + 1]!) i++;
      else j++;
      continue;
    }
    const [one, other] = [word.lines[i++]!, made.lines[j++]!];
    paired++;
    const shift = one.page === other.page ? Math.max(Math.abs(one.x - other.x), Math.abs(one.y - other.y)) : null;
    if (shift === null || shift > SHIFT_TOLERANCE_MM) moved++;
    shiftMm = Math.max(shiftMm, shift ?? 0);
  }
  const lines = Math.max(before.length, after.length);
  return { wordPages: word.pages, madePages: made.pages, lines, shiftMm: Math.round(shiftMm * 10) / 10, differ: lines - paired + moved };
}
