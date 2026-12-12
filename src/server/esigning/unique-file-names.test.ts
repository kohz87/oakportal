import { describe, expect, it } from "vitest";
import { uniqueFileNames } from "./unique-file-names";

describe("uniqueFileNames", () => {
  it("keeps every name distinct, the first unchanged, and the same length and order", () => {
    const out = uniqueFileNames(["a.pdf", "A.pdf", "a (2).pdf", "a.pdf"]);
    expect(out).toHaveLength(4);
    expect(out[0]).toBe("a.pdf");
    expect(new Set(out.map((name) => name.toLowerCase())).size).toBe(4);
  });

  it("replaces slashes and backslashes", () => {
    expect(uniqueFileNames(["x/y.pdf"])).toEqual(["x_y.pdf"]);
    expect(uniqueFileNames(["x\\y.pdf"])).toEqual(["x_y.pdf"]);
  });

  it("numbers a duplicate with no extension at the end", () => {
    expect(uniqueFileNames(["n", "n"])).toEqual(["n", "n (2)"]);
  });

  it("numbers a duplicate before its extension", () => {
    expect(uniqueFileNames(["Deed (signed).pdf", "Deed (signed).pdf"])).toEqual(["Deed (signed).pdf", "Deed (signed) (2).pdf"]);
  });
});
