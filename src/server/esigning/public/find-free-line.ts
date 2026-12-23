import type { ViewBox } from "./draw-signature-id";

// How much of the box the signature keeps above the line, at least.
const SIGNATURE = 1 / 3;

// Where a line of this size can stand in the box without touching a word or a line of the page (marks): as low as it can, in the middle before the sides. Null when
// there is no such place that leaves the signature its part.
export function findFreeLine(box: ViewBox, marks: readonly ViewBox[], width: number, height: number): { left: number; top: number } | null {
  const lowest = box.top + box.height - height;
  const highest = box.top + box.height * SIGNATURE;
  const tops = [lowest, ...marks.map((mark) => mark.top - height)].filter((top) => top <= lowest && top >= highest).sort((a, b) => b - a);
  const lefts = [box.left + (box.width - width) / 2, box.left, box.left + box.width - width];
  for (const top of tops) {
    for (const left of lefts) {
      if (!marks.some((mark) => mark.left < left + width && mark.left + mark.width > left && mark.top < top + height && mark.top + mark.height > top)) return { left, top };
    }
  }
  return null;
}
