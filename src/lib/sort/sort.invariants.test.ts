import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { chunkIds } from "@/lib/ids/chunk-ids";
import { readPage } from "@/lib/url/read-page";
import { compareValues } from "./compare-values";
import { paginateRows } from "./paginate-rows";
import { pruneSelection } from "./prune-selection";
import { sortRows } from "./sort-rows";

// Sorting and paging: a list shown in pages must be the whole list, in one order, with nothing lost or repeated.
type Row = { id: number; key: string | number | null };
const rowsArb = fc.array(fc.record({ key: fc.oneof(fc.string({ maxLength: 6 }), fc.integer({ min: -5, max: 5 }), fc.constant(null), fc.constant("")) }), { maxLength: 40 }).map((rows): Row[] => rows.map((r, id) => ({ id, key: r.key })));
const byKey = (row: Row) => row.key;
const isEmpty = (v: unknown) => v === null || v === undefined || v === "";

describe("paging", () => {
  it("the pages of a list, taken in order, are exactly the list: nothing lost, nothing repeated", () => {
    fc.assert(
      fc.property(fc.array(fc.integer(), { maxLength: 60 }), fc.integer({ min: 1, max: 12 }), (rows, size) => {
        const count = Math.max(1, Math.ceil(rows.length / size));
        const pages = Array.from({ length: count }, (_, i) => paginateRows(rows, i + 1, size));
        expect(pages.flat()).toEqual(rows);
        for (const page of pages) expect(page.length <= size).toBe(true);
      }),
      { numRuns: 200 },
    );
  });

  it("a page past the end shows the last page and a page below one shows the first", () => {
    fc.assert(
      fc.property(fc.array(fc.integer(), { maxLength: 40 }), fc.integer({ min: 1, max: 9 }), fc.integer({ min: 1, max: 1000 }), (rows, size, extra) => {
        const count = Math.max(1, Math.ceil(rows.length / size));
        expect(paginateRows(rows, count + extra, size)).toEqual(paginateRows(rows, count, size));
        expect(paginateRows(rows, 1 - extra, size)).toEqual(paginateRows(rows, 1, size));
      }),
      { numRuns: 200 },
    );
  });

  it("a page size of zero or less, or a page that is not a number, never returns an empty list for a non-empty list", () => {
    // Counterexample found: pageSize 0 and page NaN used to return [] whatever the list held.
    const rows = [1, 2, 3];
    expect(paginateRows(rows, 1, 0)).toEqual([1]);
    expect(paginateRows(rows, 1, -4)).toEqual([1]);
    expect(paginateRows(rows, Number.NaN, 2)).toEqual([1, 2]);
    expect(paginateRows(rows, 1, Number.NaN)).toEqual([1]);
  });

  it("readPage gives a whole number from 1 to 100000 for any text", () => {
    fc.assert(
      fc.property(fc.oneof(fc.string(), fc.constant(undefined), fc.array(fc.string(), { maxLength: 3 })), (value) => {
        const page = readPage(value);
        expect(Number.isInteger(page) && page >= 1 && page <= 100000).toBe(true);
      }),
      { numRuns: 300 },
    );
  });

  it("chunkIds gives back the same ids in the same order, in groups of at most the size", () => {
    fc.assert(
      fc.property(fc.array(fc.integer(), { maxLength: 80 }), fc.integer({ min: 1, max: 17 }), (ids, size) => {
        const groups = chunkIds(ids, size);
        expect(groups.flat()).toEqual(ids);
        for (const group of groups) expect(group.length >= 1 && group.length <= size).toBe(true);
      }),
      { numRuns: 200 },
    );
  });

  it("pruneSelection keeps only shown ids, in their ticked order, and never adds one", () => {
    fc.assert(
      fc.property(fc.array(fc.string({ maxLength: 3 }), { maxLength: 20 }), fc.array(fc.string({ maxLength: 3 }), { maxLength: 20 }), (ticked, shown) => {
        const kept = pruneSelection(ticked, new Set(shown));
        for (const id of kept) expect(shown.includes(id) && ticked.includes(id)).toBe(true);
        expect(pruneSelection(kept, new Set(shown))).toEqual(kept);
      }),
      { numRuns: 200 },
    );
  });
});

describe("sortRows", () => {
  it("returns every row exactly once (a permutation) and never changes the input", () => {
    fc.assert(
      fc.property(rowsArb, fc.constantFrom("asc" as const, "desc" as const), (rows, dir) => {
        const before = [...rows];
        const sorted = sortRows(rows, { key: "k", dir }, byKey);
        expect(rows).toEqual(before);
        expect([...sorted].sort((a, b) => a.id - b.id)).toEqual(before);
      }),
      { numRuns: 200 },
    );
  });

  it("puts empty values last in both directions, and orders the rest by compareValues", () => {
    fc.assert(
      fc.property(rowsArb, fc.constantFrom("asc" as const, "desc" as const), (rows, dir) => {
        const sorted = sortRows(rows, { key: "k", dir }, byKey);
        const firstEmpty = sorted.findIndex((r) => isEmpty(r.key));
        if (firstEmpty >= 0) for (const r of sorted.slice(firstEmpty)) expect(isEmpty(r.key)).toBe(true);
        const filled = sorted.filter((r) => !isEmpty(r.key));
        for (let i = 1; i < filled.length; i += 1) {
          const c = compareValues(filled[i - 1]!.key, filled[i]!.key);
          expect(dir === "asc" ? c <= 0 : c >= 0).toBe(true);
        }
      }),
      { numRuns: 200 },
    );
  });

  it("is stable: rows that tie keep their original order, in both directions", () => {
    fc.assert(
      fc.property(rowsArb, fc.constantFrom("asc" as const, "desc" as const), (rows, dir) => {
        const sorted = sortRows(rows, { key: "k", dir }, byKey);
        for (let i = 1; i < sorted.length; i += 1) {
          const a = sorted[i - 1]!;
          const b = sorted[i]!;
          const tie = (isEmpty(a.key) && isEmpty(b.key)) || (!isEmpty(a.key) && !isEmpty(b.key) && compareValues(a.key, b.key) === 0);
          if (tie) expect(a.id < b.id).toBe(true);
        }
      }),
      { numRuns: 200 },
    );
  });

  it("is idempotent: sorting a sorted list changes nothing", () => {
    fc.assert(
      fc.property(rowsArb, fc.constantFrom("asc" as const, "desc" as const), (rows, dir) => {
        const once = sortRows(rows, { key: "k", dir }, byKey);
        expect(sortRows(once, { key: "k", dir }, byKey)).toEqual(once);
      }),
      { numRuns: 200 },
    );
  });

  it("paging a sorted list shows each row on exactly one page", () => {
    fc.assert(
      fc.property(rowsArb, fc.integer({ min: 1, max: 7 }), (rows, size) => {
        const sorted = sortRows(rows, { key: "k", dir: "asc" }, byKey);
        const count = Math.max(1, Math.ceil(sorted.length / size));
        const ids = Array.from({ length: count }, (_, i) => paginateRows(sorted, i + 1, size)).flat().map((r) => r.id);
        expect(ids).toEqual(sorted.map((r) => r.id));
      }),
      { numRuns: 100 },
    );
  });
});

describe("compareValues", () => {
  const values = fc.oneof(fc.string({ maxLength: 5, unit: fc.constantFrom("a", "B", "c", "1", "2", "10", " ", "-") }), fc.integer({ min: -50, max: 50 }), fc.date({ min: new Date(0), max: new Date(4e12), noInvalidDate: true }));

  it("is antisymmetric for values of the same kind", () => {
    fc.assert(
      fc.property(values, values, (a, b) => {
        if (typeof a !== typeof b) return;
        expect(Math.sign(compareValues(a, b))).toBe(-Math.sign(compareValues(b, a)) || 0);
      }),
      { numRuns: 400 },
    );
  });

  it("is transitive for values of the same kind", () => {
    fc.assert(
      fc.property(values, values, values, (a, b, c) => {
        if (typeof a !== typeof b || typeof b !== typeof c) return;
        if (compareValues(a, b) <= 0 && compareValues(b, c) <= 0) expect(compareValues(a, c) <= 0).toBe(true);
      }),
      { numRuns: 500 },
    );
  });

  it("reads numbers inside text in number order and ignores capitals", () => {
    expect(compareValues("Unit 2", "Unit 10")).toBeLessThan(0);
    expect(compareValues("abzon", "Abzon")).toBe(0);
    expect(compareValues(9n, 10n)).toBeLessThan(0);
  });
});
