import { joinStrokes, type Stroke } from "./join-strokes";
import type { PdfBox } from "./read-pdf-marks";

// How far, in points, a drawn line may stand from its place in the Word print, as a line of text may (compare-lines.ts), and how much thicker it may be.
const NEAR = (2 / 25.4) * 72;
const THICKER = 1;

// How many of the lines and boxes drawn in one of two prints have no like in the other, page by page.
export function countStrayStrokes(word: readonly PdfBox[][], made: readonly PdfBox[][]): number {
  let stray = 0;
  for (let page = 0; page < Math.max(word.length, made.length); page++) {
    const [one, other] = [joinStrokes(word[page] ?? []), joinStrokes(made[page] ?? [])];
    const isLike = (a: Stroke, b: Stroke) => a.lies === b.lies && [a.at - b.at, a.from - b.from, a.to - b.to].every((gap) => Math.abs(gap) <= NEAR) && Math.abs(a.thick - b.thick) <= THICKER;
    const alone = (some: readonly Stroke[], others: readonly Stroke[]) => some.filter((each) => !others.some((like) => isLike(each, like))).length;
    stray += Math.max(alone(one, other), alone(other, one));
  }
  return stray;
}
