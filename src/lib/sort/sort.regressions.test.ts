import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { chunkIds } from "@/lib/ids/chunk-ids";
import { compareValues } from "./compare-values";
import { paginateRows } from "./paginate-rows";
import { pruneSelection } from "./prune-selection";

// Regression properties: sorting ignored capitals and numbers inside text ("Unit 10" before "Unit 2"), a bulk action reached ticked rows
// that were no longer on screen after a page, sort or filter change, and a long id list went into one query.
const letters = fc.stringMatching(/^[A-Za-z]{1,10}$/);

describe("compareValues", () => {
  it("text sorts without regard to capitals", () => {
    fc.assert(
      fc.property(letters, (text) => {
        expect(compareValues(text, text.toUpperCase())).toBe(0);
        expect(compareValues(text.toLowerCase(), text.toUpperCase())).toBe(0);
      }),
      { numRuns: 100 },
    );
  });
  it("numbers inside text sort in number order", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 5000 }), fc.integer({ min: 1, max: 5000 }), letters, (n, gap, word) => {
        expect(compareValues(word + " " + n, word + " " + (n + gap))).toBeLessThan(0);
        expect(compareValues(word + " " + (n + gap), word + " " + n)).toBeGreaterThan(0);
      }),
      { numRuns: 150 },
    );
  });
  it("is the opposite way round when the two values swap places", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 8 }), fc.string({ maxLength: 8 }), (a, b) => {
        expect(Math.sign(compareValues(a, b))).toBe(-Math.sign(compareValues(b, a)) || 0);
      }),
      { numRuns: 200 },
    );
  });
});

describe("pruneSelection", () => {
  it("keeps only ticked ids that are still shown, in their order, and never an id that is not on screen", () => {
    fc.assert(
      fc.property(fc.array(fc.nat({ max: 30 }).map(String), { maxLength: 20 }), fc.array(fc.nat({ max: 30 }).map(String), { maxLength: 20 }), (ticked, shownList) => {
        const shown = new Set(shownList);
        const kept = pruneSelection(ticked, shown);
        for (const id of kept) expect(shown.has(id)).toBe(true);
        expect(kept).toEqual(ticked.filter((id) => shown.has(id)));
      }),
      { numRuns: 150 },
    );
  });
});

describe("paginateRows", () => {
  it("the pages together are the whole list once, and no page is longer than its size", () => {
    fc.assert(
      fc.property(fc.array(fc.integer(), { maxLength: 60 }), fc.integer({ min: 1, max: 12 }), (rows, size) => {
        const pageCount = Math.max(1, Math.ceil(rows.length / size));
        const pages = Array.from({ length: pageCount }, (_, i) => paginateRows(rows, i + 1, size));
        expect(pages.flat()).toEqual(rows);
        for (const page of pages) expect(page.length).toBeLessThanOrEqual(size);
      }),
      { numRuns: 150 },
    );
  });
  it("a page number outside the list is moved to the nearest real page, never an empty one", () => {
    fc.assert(
      fc.property(fc.array(fc.integer(), { minLength: 1, maxLength: 40 }), fc.integer({ min: 1, max: 9 }), fc.integer({ min: -50, max: 500 }), (rows, size, page) => {
        expect(paginateRows(rows, page, size).length).toBeGreaterThan(0);
      }),
      { numRuns: 150 },
    );
  });
});

describe("chunkIds", () => {
  it("cuts a list into non-empty groups of at most the size that put back together are the list", () => {
    fc.assert(
      fc.property(fc.array(fc.integer(), { maxLength: 80 }), fc.integer({ min: 1, max: 15 }), (ids, size) => {
        const groups = chunkIds(ids, size);
        expect(groups.flat()).toEqual(ids);
        expect(groups.length).toBe(Math.ceil(ids.length / size));
        for (const group of groups) {
          expect(group.length).toBeGreaterThan(0);
          expect(group.length).toBeLessThanOrEqual(size);
        }
      }),
      { numRuns: 150 },
    );
  });
});
