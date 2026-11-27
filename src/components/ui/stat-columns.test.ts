import { describe, expect, it } from "vitest";
import { statColumns } from "./stat-columns";

describe("statColumns", () => {
  it("fills every row evenly", () => {
    expect(statColumns(4, 3)).toEqual({ cols: 2, span: 1 });
    expect(statColumns(5, 4)).toEqual({ cols: 3, span: 1 });
    expect(statColumns(7, 5)).toEqual({ cols: 4, span: 1 });
    expect(statColumns(6, 5)).toEqual({ cols: 3, span: 1 });
  });
  it("uses one row when the tiles fit", () => {
    expect(statColumns(4, 6)).toEqual({ cols: 4, span: 1 });
    expect(statColumns(1, 1)).toEqual({ cols: 1, span: 1 });
  });
  it("lets a lone last tile span the row when nothing else works", () => {
    expect(statColumns(3, 2)).toEqual({ cols: 2, span: 2 });
    expect(statColumns(5, 2)).toEqual({ cols: 2, span: 2 });
  });
});
