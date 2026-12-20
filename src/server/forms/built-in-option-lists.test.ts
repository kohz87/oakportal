import { describe, expect, it } from "vitest";
import { BUILT_IN_OPTION_LISTS } from "./built-in-option-lists";

describe("BUILT_IN_OPTION_LISTS", () => {
  it("four lists with unique keys", () => {
    expect(BUILT_IN_OPTION_LISTS).toHaveLength(4);
    expect(new Set(BUILT_IN_OPTION_LISTS.map((list) => list.normalizedKey)).size).toBe(4);
    expect(new Set(BUILT_IN_OPTION_LISTS.map((list) => list.builtInKey)).size).toBe(4);
  });

  it("ssic cannot be replaced", () => {
    const ssic = BUILT_IN_OPTION_LISTS.find((list) => list.builtInKey === "ssic");
    expect(ssic?.allowCsvReplace).toBe(false);
    expect(ssic?.entries()).toEqual([]);
  });
});
