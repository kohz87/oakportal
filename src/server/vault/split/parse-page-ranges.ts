import type { PageRange } from "./split-types";

// Reads "1-2,3,4-6" into ranges. Anything that is not a page or a run of pages gives null.
export function parsePageRanges(text: string): PageRange[] | null {
  const ranges: PageRange[] = [];
  for (const piece of text.split(",")) {
    const match = /^\s*(\d{1,5})\s*(?:-\s*(\d{1,5}))?\s*$/.exec(piece);
    if (!match) return null;
    const from = Number(match[1]);
    ranges.push({ from, to: match[2] === undefined ? from : Number(match[2]) });
  }
  return ranges;
}
