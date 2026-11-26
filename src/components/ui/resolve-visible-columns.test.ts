import { describe, expect, it } from "vitest";
import { resolveVisibleColumns, type ColumnOption } from "./resolve-visible-columns";

const columns: ColumnOption[] = [
  { key: "name", label: "Company", required: true },
  { key: "stage", label: "Stage" },
  { key: "risk", label: "Risk" },
  { key: "fye", label: "FYE" },
];

describe("resolveVisibleColumns", () => {
  it("keeps column order, not the order of the stored keys", () => {
    expect(resolveVisibleColumns(columns, ["fye", "stage"])).toEqual(["name", "stage", "fye"]);
  });

  it("always includes required columns", () => {
    expect(resolveVisibleColumns(columns, [])).toEqual(["name"]);
  });

  it("drops keys that are not columns", () => {
    expect(resolveVisibleColumns(columns, ["risk", "gone", "other"])).toEqual(["name", "risk"]);
  });

  it("does not repeat a column that is requested twice", () => {
    expect(resolveVisibleColumns(columns, ["stage", "stage"])).toEqual(["name", "stage"]);
  });
});
