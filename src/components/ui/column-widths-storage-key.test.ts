import { describe, expect, it } from "vitest";
import { columnStorageKey } from "./column-storage-key";
import { columnWidthsStorageKey } from "./column-widths-storage-key";

describe("columnWidthsStorageKey", () => {
  it("names the saved widths of one table", () => {
    expect(columnWidthsStorageKey("esigning-list")).toBe("oakportal.colwidths.esigning-list");
  });

  it("never collides with the key of the table's visible columns", () => {
    expect(columnWidthsStorageKey("esigning-list")).not.toBe(columnStorageKey("esigning-list"));
  });
});
