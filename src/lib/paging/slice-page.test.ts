import { describe, expect, it } from "vitest";
import { slicePage } from "./slice-page";

const items = Array.from({ length: 23 }, (_, index) => index + 1);

// Pages of a list held in memory: the rows, the total, and a page clamped to the list.
describe("slicePage", () => {
  it("gives the first ten rows and the whole total on page 1", () => {
    const page = slicePage(items, 1, 10);
    expect(page.rows).toEqual(items.slice(0, 10));
    expect(page.total).toBe(23);
    expect(page.page).toBe(1);
    expect(page.pageSize).toBe(10);
  });

  it("gives the last three rows on page 3", () => {
    expect(slicePage(items, 3, 10).rows).toEqual([21, 22, 23]);
  });

  it("answers the last page for a page past the end", () => {
    expect(slicePage(items, 99, 10)).toMatchObject({ page: 3, rows: [21, 22, 23] });
  });

  it("answers page 1 for page 0", () => {
    expect(slicePage(items, 0, 10)).toMatchObject({ page: 1, rows: items.slice(0, 10) });
  });

  it("gives no rows and page 1 for an empty list", () => {
    expect(slicePage([], 1, 10)).toEqual({ rows: [], total: 0, page: 1, pageSize: 10 });
  });
});
