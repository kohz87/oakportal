import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { readAcraRefusedDrops } from "./read-acra-refused-drops";

describe("readAcraRefusedDrops", () => {
  it("reads the drops, including a dataset that kept none", () => {
    expect(readAcraRefusedDrops([{ dataset: null, previous: 400, kept: 300 }, { dataset: "D", previous: 40, kept: 0 }])).toEqual([
      { dataset: null, previous: 400, kept: 300 },
      { dataset: "D", previous: 40, kept: 0 },
    ]);
  });

  it("gives an empty list for anything that is not a list, and drops malformed entries", () => {
    for (const value of [null, undefined, "x", 3, {}, [], [null], ["a"], [{ dataset: 4, previous: 3, kept: 1 }], [{ dataset: "D", previous: "3", kept: 1 }], [{ dataset: "D", previous: 0, kept: 0 }], [{ dataset: "D", previous: 5, kept: -1 }], [{ dataset: "D", previous: 5 }]]) {
      expect(readAcraRefusedDrops(value)).toEqual([]);
    }
  });

  // Property: whatever is stored, the result holds only well-formed drops, and reading what was read changes nothing.
  it("never returns a malformed drop and is stable", () => {
    fc.assert(
      fc.property(fc.jsonValue(), (value) => {
        const drops = readAcraRefusedDrops(value);
        for (const drop of drops) {
          expect(drop.dataset === null || typeof drop.dataset === "string").toBe(true);
          expect(drop.previous).toBeGreaterThan(0);
          expect(drop.kept).toBeGreaterThanOrEqual(0);
        }
        expect(readAcraRefusedDrops(drops)).toEqual(drops);
      }),
    );
  });
});
