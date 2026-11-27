import { describe, expect, it } from "vitest";
import { duplicatePairsPreview, DUPLICATES_PREVIEW_LIMIT } from "./duplicate-pairs-preview";

describe("duplicatePairsPreview", () => {
  it("caps the dialog at 50 pairs and says how many more the page holds", () => {
    const pairs = Array.from({ length: 73 }, (_, index) => index);
    const { shown, more } = duplicatePairsPreview(pairs);
    expect(DUPLICATES_PREVIEW_LIMIT).toBe(50);
    expect(shown).toHaveLength(50);
    expect(shown[0]).toBe(0);
    expect(more).toBe(23);
  });

  it("shows everything when there are 50 or fewer", () => {
    expect(duplicatePairsPreview([1, 2, 3])).toEqual({ shown: [1, 2, 3], more: 0 });
    expect(duplicatePairsPreview(Array.from({ length: 50 }, (_, index) => index)).more).toBe(0);
  });
});
