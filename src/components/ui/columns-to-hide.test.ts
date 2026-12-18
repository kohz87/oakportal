import { describe, expect, it } from "vitest";
import { columnsToHide, type FitColumn } from "./columns-to-hide";

// ZZ UX TEST table: a kept column of 120px, then three columns of 100px each (420px in all).
const columns: FitColumn[] = [
  { key: "a", label: "ZZ A", px: 120, keep: true },
  { key: "b", label: "ZZ B", px: 100 },
  { key: "c", label: "ZZ C", px: 100 },
  { key: "d", label: "ZZ D", px: 100 },
];

describe("columnsToHide", () => {
  it("hides nothing when the columns fit or the width is not measured", () => {
    expect(columnsToHide(420, columns, 0)).toEqual([]);
    expect(columnsToHide(0, columns, 0)).toEqual([]);
  });
  it("hides the columns from the right until the rest fit", () => {
    expect(columnsToHide(419, columns, 0)).toEqual(["d"]);
    expect(columnsToHide(300, columns, 0)).toEqual(["d", "c"]);
  });
  it("hides the named columns first, in the order named", () => {
    expect(columnsToHide(320, columns, 0, ["b"])).toEqual(["b"]);
    expect(columnsToHide(220, columns, 0, ["b"])).toEqual(["b", "d"]);
  });
  it("never hides a kept column, and returns every candidate when they run out", () => {
    expect(columnsToHide(50, columns, 0)).toEqual(["d", "c", "b"]);
  });
  it("ignores hidden-first keys that are kept, unknown or repeated", () => {
    expect(columnsToHide(320, columns, 0, ["a", "zz", "b", "b"])).toEqual(["b"]);
  });
  it("counts the extra width (the row actions cell)", () => {
    expect(columnsToHide(420, columns, 104)).toEqual(["d", "c"]);
  });
});
