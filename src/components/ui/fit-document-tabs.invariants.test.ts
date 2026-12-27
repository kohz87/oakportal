import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { fitDocumentTabs } from "./fit-document-tabs";

// 1 to 30 documents, any of them chosen, in every strip a page from 390 to 1920 px can have, and narrower.
const strips = fc.integer({ min: 1, max: 30 }).chain((count) => fc.record({ count: fc.constant(count), current: fc.integer({ min: 0, max: count - 1 }), width: fc.integer({ min: 200, max: 1920 }) }));

describe("which documents are tabs", () => {
  it("every document is a tab or behind +N, once, in its own order, and the chosen one is a tab", () => {
    fc.assert(
      fc.property(strips, (strip) => {
        const { shown, rest } = fitDocumentTabs(strip);
        expect([...shown, ...rest].sort((a, b) => a - b)).toEqual(Array.from({ length: strip.count }, (_, index) => index));
        for (const list of [shown, rest]) expect([...list].sort((a, b) => a - b)).toEqual(list);
        expect(shown).toContain(strip.current);
      }),
    );
  });

  it("what is shown fits, with room for each low tab beside the chosen one, and 150 px for each with its whole name", () => {
    fc.assert(
      fc.property(strips, (strip) => {
        const { compact, shown, rest } = fitDocumentTabs(strip);
        const gaps = 4 * (shown.length - 1);
        const need = compact ? (strip.width < 500 ? 170 : 230) + (strip.width < 500 ? 72 : 94) * (shown.length - 1) + gaps + (rest.length > 0 ? 90 : 0) : shown.length === 1 ? 0 : 150 * shown.length + gaps;
        // Under 260 px the chosen tab gives way itself.
        if (strip.width >= 260 || shown.length > 1) expect(need).toBeLessThanOrEqual(strip.width);
      }),
    );
  });

  // Regression, 28 Dec 2026: from four documents on names were cut, with free room beside them.
  // Second, the same day: six at 1920 px were cut, with more room for each than five had at 1440.
  it("whole names while each document has 150 px, however many there are, and low tabs with less", () => {
    fc.assert(
      fc.property(strips, (strip) => {
        const { compact, rest } = fitDocumentTabs(strip);
        expect(compact).toBe(strip.count > 1 && (strip.width - 4 * (strip.count - 1)) / strip.count < 150);
        if (!compact) expect(rest).toEqual([]);
      }),
    );
  });

  it("a wider strip never has fewer tabs, and choosing a document that has a tab moves none", () => {
    fc.assert(
      fc.property(strips, fc.nat(), (strip, pick) => {
        const { shown, compact } = fitDocumentTabs(strip);
        // At 500 px the room kept for each tab grows from a phone's.
        if (compact && strip.width !== 499) expect(fitDocumentTabs({ ...strip, width: strip.width + 1 }).shown.length).toBeGreaterThanOrEqual(shown.length);
        const first = fitDocumentTabs({ ...strip, current: 0 });
        expect(fitDocumentTabs({ ...strip, current: first.shown[pick % first.shown.length]! }).shown).toEqual(first.shown);
      }),
    );
  });

  it("shows all before the strip is measured", () => {
    expect(fitDocumentTabs({ count: 8, current: 7, width: 0 })).toEqual({ compact: false, shown: [0, 1, 2, 3, 4, 5, 6, 7], rest: [] });
  });
});
