import { countNoun } from "@/lib/labels/count-noun";
import { ValidationError } from "@/lib/errors";
import type { PageRange } from "./split-types";

// Each range must run forwards inside the document, and the ranges must not overlap. They may leave pages out.
export function assertValidRanges(ranges: readonly PageRange[], pageCount: number): void {
  let last = 0;
  for (const range of [...ranges].sort((a, b) => a.from - b.from)) {
    if (range.to < range.from) {
      throw new ValidationError("A part must end on or after the page it starts on.", { ranges: ["Check the page ranges."] });
    }
    if (range.to > pageCount) {
      throw new ValidationError("This document has " + countNoun(pageCount, "page") + ".", { ranges: ["A part runs past the last page."] });
    }
    if (range.from <= last) {
      throw new ValidationError("The parts overlap.", { ranges: ["A page can be in only one part."] });
    }
    last = range.to;
  }
}
