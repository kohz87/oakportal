import { describe, expect, it } from "vitest";
import { LAYOUT_WIDTHS, readLayoutWidth } from "./layout-width";

describe("readLayoutWidth", () => {
  it("returns each of the six widths", () => {
    for (const width of LAYOUT_WIDTHS) expect(readLayoutWidth(width)).toBe(width);
  });
  it("has the six widths the builder offers", () => {
    expect([...LAYOUT_WIDTHS]).toEqual([25, 33, 50, 66, 75, 100]);
  });
  it("a number that is not a width reads as full width", () => {
    expect(readLayoutWidth(40)).toBe(100);
    expect(readLayoutWidth(0)).toBe(100);
  });
  it("null, undefined and text read as full width", () => {
    expect(readLayoutWidth(null)).toBe(100);
    expect(readLayoutWidth(undefined)).toBe(100);
    expect(readLayoutWidth("50")).toBe(100);
  });
});
