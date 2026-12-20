import { describe, expect, it } from "vitest";
import { readFormSort } from "./read-form-sort";

describe("readFormSort", () => {
  it("reads the three valid values", () => {
    expect(readFormSort("updated")).toBe("updated");
    expect(readFormSort("created")).toBe("created");
    expect(readFormSort("name")).toBe("name");
  });
  it("uses the first value when the parameter is repeated", () => {
    expect(readFormSort(["name", "created"])).toBe("name");
  });
  it("falls back to last changed for junk, a missing value or an empty list", () => {
    expect(readFormSort("sideways")).toBe("updated");
    expect(readFormSort("Name")).toBe("updated");
    expect(readFormSort(undefined)).toBe("updated");
    expect(readFormSort([])).toBe("updated");
  });
});
