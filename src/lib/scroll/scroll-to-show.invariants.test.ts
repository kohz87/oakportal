import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { scrollToShow } from "./scroll-to-show";

const cases = fc.record({ top: fc.integer({ min: -9000, max: 9000 }), height: fc.integer({ min: 1, max: 3000 }), start: fc.integer({ min: 0, max: 200 }), size: fc.integer({ min: 40, max: 1200 }) });

describe("scrolling a section into sight", () => {
  it("shows all of it between the bars, or as much as fits from its start, and then moves no more", () => {
    fc.assert(
      fc.property(cases, ({ top, height, start, size }) => {
        const band = { top: start, bottom: start + size };
        const by = scrollToShow({ top, bottom: top + height }, band);
        const seen = { top: top - by, bottom: top + height - by };
        expect(seen.top).toBeGreaterThanOrEqual(band.top);
        if (height <= size / 2) expect(seen.bottom).toBeLessThanOrEqual(band.bottom);
        else expect(seen.top).toBeLessThanOrEqual(band.top + size / 2 + 1);
        expect(Math.abs(scrollToShow(seen, band))).toBeLessThan(0.001);
      }),
    );
  });

  it("leaves a page alone whose section can be read, and lifts one that stands just over the Publish bar", () => {
    expect(scrollToShow({ top: 200, bottom: 300 }, { top: 100, bottom: 800 })).toBe(0);
    expect(scrollToShow({ top: 770, bottom: 850 }, { top: 100, bottom: 800 })).toBe(74);
  });
});
