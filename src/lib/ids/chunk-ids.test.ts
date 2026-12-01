import { describe, expect, it } from "vitest";
import { chunkIds } from "./chunk-ids";

describe("chunkIds", () => {
  it("cuts a long list into groups no longer than the size", () => {
    expect(chunkIds([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
  });
  it("gives no groups for an empty list", () => {
    expect(chunkIds([])).toEqual([]);
  });
  it("keeps up to 10,000 ids in one group by default", () => {
    expect(chunkIds(Array.from({ length: 10_001 }, (_, i) => i)).map((group) => group.length)).toEqual([10_000, 1]);
  });
});
