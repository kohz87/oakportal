import type { StrokeKind } from "../../../src/lib/templates/oak-doc/to-tiptap/print-comparison-schema";
import type { Stroke } from "./join-strokes";
import type { PdfLine } from "./read-pdf-lines";

const PT = 72 / 25.4;
// How near, in points, two strokes that touch are, and a line of words to the stroke drawn right under it.
const TOUCH = 3;
const UNDER = 4.5;

// What a drawn line of a page is, by what is around it: strokes are all of that page, lines its lines of text. Asked only of one that is not as in Word.
export function strokeKind(stroke: Stroke, strokes: readonly Stroke[], lines: readonly PdfLine[]): StrokeKind {
  const touches = strokes.some((other) => other.lies !== stroke.lies && other.from - TOUCH <= stroke.at && other.to + TOUCH >= stroke.at && stroke.from - TOUCH <= other.at && stroke.to + TOUCH >= other.at);
  if (!stroke.lies || touches) return "table edge";
  // The line of words it is drawn close under, if any, and how much of the stroke has letters over it.
  const near = lines.filter(({ y }) => stroke.at - y * PT >= -1 && stroke.at - y * PT <= UNDER);
  const letters = near.flatMap((line) => line.letters).filter((letter) => (letter.x * PT + 0.5 >= stroke.from && letter.x * PT <= stroke.to));
  if (letters.length > 0) return "under words";
  return near.length > 0 ? "beside words" : "line of a paragraph";
}
