import { describe, expect, it } from "vitest";
import { builderCellClass, type BuilderCellFields } from "./builder-cell-class";

function field(extra: BuilderCellFields = {}): BuilderCellFields {
  return { layoutWidth: 100, breakBefore: false, isPageBreak: false, ...extra };
}

describe("builderCellClass", () => {
  it("gives each of the six widths its class", () => {
    for (const width of [25, 33, 50, 66, 75, 100]) expect(builderCellClass(field({ layoutWidth: width }))).toBe("frm-w-" + width);
  });
  it("a page break is always full width", () => {
    expect(builderCellClass(field({ layoutWidth: 25, isPageBreak: true }))).toBe("frm-w-100");
  });
  it("a new row adds frm-new", () => {
    expect(builderCellClass(field({ layoutWidth: 50, breakBefore: true }))).toBe("frm-w-50 frm-new");
  });
  it("an unknown width is full width", () => {
    expect(builderCellClass(field({ layoutWidth: 40 }))).toBe("frm-w-100");
  });
});
