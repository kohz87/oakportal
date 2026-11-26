import { describe, expect, it } from "vitest";
import { mergeOptionList } from "./merge-option-list";

describe("mergeOptionList", () => {
  it("adds current values that the list does not have, once, and keeps the list order", () => {
    const options = [{ id: "c1", name: "Kopi Lane" }, { id: "c2", name: "Harbourline" }];
    const merged = mergeOptionList(options, [{ id: "c9", name: "Retired Co" }, { id: "c1", name: "Kopi Lane" }]);
    expect(merged.map((option) => option.id)).toEqual(["c1", "c2", "c9"]);
  });
});
