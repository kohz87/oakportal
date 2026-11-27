import type { PageRange } from "./split-types";

// "3" for a single page, "1-2" for a run of pages.
export function formatPageRange(range: PageRange): string {
  return range.from === range.to ? String(range.from) : range.from + "-" + range.to;
}
