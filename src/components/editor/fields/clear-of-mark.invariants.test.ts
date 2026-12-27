import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { clearOfMark } from "./clear-of-mark";

describe("the menu of fields and the place the field goes to", () => {
  it("never lies over it in a window of at least 620 pixels, and stays in the window", () => {
    fc.assert(
      fc.property(fc.integer({ min: 620, max: 2600 }), fc.nat(), fc.nat(), fc.integer({ min: 0, max: 900 }), (width, menuSeed, markSeed, at) => {
        const left = 8 + (menuSeed % (width - 276));
        const menu = { left, right: left + 260, top: 100 };
        const x = 8 + (markSeed % (width - 18));
        const mark = { left: x, right: x + 2, top: at, bottom: at + 18 };
        const by = clearOfMark(menu, mark, width);
        const now = { left: menu.left + by, right: menu.right + by };
        expect(now.left).toBeGreaterThanOrEqual(8);
        expect(now.right).toBeLessThanOrEqual(width - 8);
        expect(mark.bottom <= menu.top || mark.right <= now.left || mark.left >= now.right).toBe(true);
        expect(Math.abs(clearOfMark({ ...now, top: 100 }, mark, width))).toBe(0);
      }),
    );
  });
});
