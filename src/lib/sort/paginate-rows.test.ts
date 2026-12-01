import { describe, expect, it } from "vitest";
import { paginateRows } from "./paginate-rows";

const rows = [1, 2, 3, 4, 5];

describe("paginateRows", () => {
  it("cuts a page", () => {
    expect(paginateRows(rows, 1, 2)).toEqual([1, 2]);
    expect(paginateRows(rows, 3, 2)).toEqual([5]);
  });
  it("keeps a page number that is too high or too low on the last or first page", () => {
    expect(paginateRows(rows, 99, 2)).toEqual([5]);
    expect(paginateRows(rows, 0, 2)).toEqual([1, 2]);
    expect(paginateRows([], 1, 2)).toEqual([]);
  });
});
