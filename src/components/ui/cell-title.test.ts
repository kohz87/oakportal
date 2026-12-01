import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { cellTitle } from "./cell-title";
import type { DataColumn } from "./data-table-types";

interface Row {
  name: string;
}
const column: DataColumn<Row> = { key: "name", label: "Name" };

describe("cellTitle", () => {
  it("uses plain text as its own title", () => {
    expect(cellTitle({ name: "x" }, column, "Kopi Pte. Ltd.", null)).toBe("Kopi Pte. Ltd.");
    expect(cellTitle({ name: "x" }, column, 12, null)).toBe("12");
  });
  it("adds the second line under the first", () => {
    expect(cellTitle({ name: "x" }, column, "Kopi", "201912345A")).toBe("Kopi\n201912345A");
  });
  it("needs the column's title for content that is not text", () => {
    expect(cellTitle({ name: "x" }, column, createElement("span"), null)).toBeUndefined();
    expect(cellTitle({ name: "Kopi" }, { ...column, title: (row) => row.name }, createElement("span"), null)).toBe("Kopi");
  });
});
