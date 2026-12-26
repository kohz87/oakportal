import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { dropPlace } from "./drop-place";

describe("where a dragged row goes", () => {
  const rows = Array.from({ length: 5 }, (_, i) => ({ top: i * 60, bottom: i * 60 + 54 }));

  it("the line it shows is where the row ends up, wherever the pointer is", () => {
    fc.assert(fc.property(fc.nat(4), fc.integer({ min: -200, max: 600 }), (from, y) => {
      const { index, row, edge } = dropPlace(rows, from, y);
      const left = [0, 1, 2, 3, 4].filter((one) => one !== from);
      const after = [...left.slice(0, index), from, ...left.slice(index)];
      // The rows above the line are the rows before it in the new order.
      const above = [0, 1, 2, 3, 4].filter((one) => (edge === "above" ? one < row : one <= row) && one !== from);
      expect(after.slice(0, after.indexOf(from))).toEqual(above);
    }));
  });

  it("stays where it is while the pointer is over it, and goes first or last beyond the list", () => {
    for (const from of [0, 2, 4]) expect(dropPlace(rows, from, from * 60 + 27).index).toBe(from);
    expect(dropPlace(rows, 2, -500).index).toBe(0);
    expect(dropPlace(rows, 2, 900).index).toBe(4);
  });
});
