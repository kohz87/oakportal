import { describe, expect, it } from "vitest";
import { pruneSelection } from "./prune-selection";

describe("pruneSelection", () => {
  it("keeps only ticks that are on screen", () => {
    expect(pruneSelection(["a", "b", "c"], new Set(["b", "c", "d"]))).toEqual(["b", "c"]);
  });
  it("drops everything when the page changed to other rows", () => {
    expect(pruneSelection(["a"], new Set(["x"]))).toEqual([]);
    expect(pruneSelection([], new Set(["x"]))).toEqual([]);
  });
});
