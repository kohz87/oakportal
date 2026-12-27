import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { sheetZoom, ZOOM_STEPS, type SheetZoom } from "./sheet-zoom";
import { stepZoom } from "./step-zoom";

const wishes = fc.oneof(fc.constant<SheetZoom>("fit"), fc.constantFrom<SheetZoom>(...ZOOM_STEPS));
const fits = fc.double({ min: 0.3, max: 3, noNaN: true });

describe("the size of the pages in an editor", () => {
  it("is never wider than its place, and without a wish that of the paper where there is room", () => {
    fc.assert(fc.property(wishes, fits, (wish, fit) => void expect(sheetZoom(wish, fit)).toBeLessThanOrEqual(fit)));
    expect([sheetZoom(1, 1.4), sheetZoom(1, 0.8), sheetZoom("fit", 1.4), sheetZoom("fit", 3)]).toEqual([1, 0.8, 1.4, 2]);
  });

  it("changes with every step there is, and the steps lead from the smallest to Fit width and back", () => {
    fc.assert(
      fc.property(wishes, fits, fc.constantFrom(1 as const, -1 as const), (start, fit, way) => {
        let wish = start;
        for (let count = 0; ; count++) {
          expect(count).toBeLessThanOrEqual(ZOOM_STEPS.length + 1);
          const next = stepZoom(wish, fit, way);
          if (next === null) break;
          expect((sheetZoom(next, fit) - sheetZoom(wish, fit)) * way).toBeGreaterThan(0);
          wish = next;
        }
        if (way === 1) expect(sheetZoom(wish, fit)).toBeCloseTo(sheetZoom("fit", fit), 1);
        else expect(sheetZoom(wish, fit)).toBeLessThanOrEqual(ZOOM_STEPS[0] + 0.005);
      }),
    );
  });
});
