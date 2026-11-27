import type { PageRange } from "./split-types";

// Turns "cut after page n" points into the page ranges they make. A point is the last page of a part: points 2 and 4 on a
// 6-page file give 1-2, 3-4 and 5-6. Points outside 1..pageCount-1, and repeats, are ignored.
export function rangesFromSplitPoints(pageCount: number, points: readonly number[]): PageRange[] {
  const cuts = [...new Set(points)].filter((n) => Number.isInteger(n) && n >= 1 && n < pageCount).sort((a, b) => a - b);
  const ranges: PageRange[] = [];
  let from = 1;
  for (const cut of cuts) {
    ranges.push({ from, to: cut });
    from = cut + 1;
  }
  if (pageCount >= 1) ranges.push({ from, to: pageCount });
  return ranges;
}
