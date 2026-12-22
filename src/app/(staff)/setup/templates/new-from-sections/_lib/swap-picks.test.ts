import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { swapPicks } from "./swap-picks";

describe("swapPicks", () => {
  it("moves one entry past its neighbour, loses none, and moving back undoes it", () => {
    fc.assert(fc.property(fc.uniqueArray(fc.nat(50)), fc.integer({ min: -1, max: 12 }), fc.constantFrom(-1 as const, 1 as const), (list, at, by) => {
      const next = swapPicks(list, at, by);
      expect([...next].sort()).toEqual([...list].sort());
      const moves = at >= 0 && at < list.length && at + by >= 0 && at + by < list.length;
      if (moves) expect(next.indexOf(list[at]!)).toBe(at + by);
      expect(moves ? swapPicks(next, at + by, by === 1 ? -1 : 1) : next).toEqual(list);
    }));
  });
});
