import { describe, expect, it } from "vitest";
import { parsePageRanges } from "./parse-page-ranges";
import { rangesFromSplitPoints } from "./ranges-from-split-points";

describe("rangesFromSplitPoints", () => {
  it("cuts after the given pages", () => {
    expect(rangesFromSplitPoints(6, [4, 2])).toEqual([
      { from: 1, to: 2 },
      { from: 3, to: 4 },
      { from: 5, to: 6 },
    ]);
  });
  it("ignores repeats and points outside the document, and gives one part for no cuts", () => {
    expect(rangesFromSplitPoints(4, [2, 2, 0, 4, 9])).toEqual([{ from: 1, to: 2 }, { from: 3, to: 4 }]);
    expect(rangesFromSplitPoints(3, [])).toEqual([{ from: 1, to: 3 }]);
  });
});

describe("parsePageRanges", () => {
  it("reads pages and runs", () => {
    expect(parsePageRanges("1-2, 3,5-6")).toEqual([{ from: 1, to: 2 }, { from: 3, to: 3 }, { from: 5, to: 6 }]);
  });
  it("refuses anything else", () => {
    expect(parsePageRanges("")).toBeNull();
    expect(parsePageRanges("a-b")).toBeNull();
  });
});
