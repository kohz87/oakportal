import { describe, expect, it } from "vitest";
import { publicCellClass } from "./public-cell-class";

describe("publicCellClass", () => {
  it("adds the class for each side-by-side width", () => {
    for (const width of [25, 33, 50, 66, 75]) expect(publicCellClass(width, undefined)).toBe("pub-cell pub-w-" + width);
  });
  it("full width has no width class", () => {
    expect(publicCellClass(100, undefined)).toBe("pub-cell");
  });
  it("a width that is not one of the widths has no width class", () => {
    expect(publicCellClass(40, undefined)).toBe("pub-cell");
    expect(publicCellClass(null, undefined)).toBe("pub-cell");
  });
  it("a new row adds pub-new", () => {
    expect(publicCellClass(50, true)).toBe("pub-cell pub-w-50 pub-new");
  });
  it("nothing given is the plain cell", () => {
    expect(publicCellClass(undefined, undefined)).toBe("pub-cell");
  });
});
