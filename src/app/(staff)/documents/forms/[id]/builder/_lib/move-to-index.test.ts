import { describe, expect, it } from "vitest";
import { moveToIndex } from "./move-to-index";

const ITEMS = ["a", "b", "c", "d"];

describe("moveToIndex", () => {
  it("moves an item down", () => {
    expect(moveToIndex(ITEMS, 0, 2)).toEqual(["b", "c", "a", "d"]);
  });

  it("moves an item up", () => {
    expect(moveToIndex(ITEMS, 3, 1)).toEqual(["a", "d", "b", "c"]);
  });

  it("clamps the target to the ends of the list", () => {
    expect(moveToIndex(ITEMS, 1, 99)).toEqual(["a", "c", "d", "b"]);
    expect(moveToIndex(ITEMS, 2, -5)).toEqual(["c", "a", "b", "d"]);
  });

  it("returns an equal list when the index does not change", () => {
    expect(moveToIndex(ITEMS, 2, 2)).toEqual(ITEMS);
  });

  it("returns a copy in the same order when from is out of range, and never changes the input", () => {
    const input = ["a", "b"];
    const result = moveToIndex(input, 5, 0);
    expect(result).toEqual(["a", "b"]);
    expect(result).not.toBe(input);
    moveToIndex(input, 0, 1);
    expect(input).toEqual(["a", "b"]);
  });
});
