import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { isCategoryCut } from "./is-category-cut";

describe("isCategoryCut", () => {
  it("follows the kind of document the chip shows: generated, vault, or both under All", () => {
    fc.assert(
      fc.property(fc.boolean(), fc.boolean(), fc.constantFrom("Treasury", "Corporate secretarial", "Not sorted"), (vaultCut, generatedCut, category) => {
        expect(isCategoryCut("all", vaultCut, generatedCut)).toBe(vaultCut || generatedCut);
        expect(isCategoryCut("Generated", vaultCut, generatedCut)).toBe(generatedCut);
        expect(isCategoryCut(category, vaultCut, generatedCut)).toBe(vaultCut);
      }),
    );
  });
});
