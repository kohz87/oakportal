import { describe, expect, it } from "vitest";
import { tabKeyTarget } from "./tab-key-target";

describe("tabKeyTarget", () => {
  it("moves right and left one tab", () => {
    expect(tabKeyTarget("ArrowRight", 1, 4)).toBe(2);
    expect(tabKeyTarget("ArrowLeft", 2, 4)).toBe(1);
  });

  it("wraps around at both ends", () => {
    expect(tabKeyTarget("ArrowRight", 3, 4)).toBe(0);
    expect(tabKeyTarget("ArrowLeft", 0, 4)).toBe(3);
  });

  it("Home goes to the first tab and End to the last", () => {
    expect(tabKeyTarget("Home", 2, 5)).toBe(0);
    expect(tabKeyTarget("End", 2, 5)).toBe(4);
  });

  it("other keys do nothing", () => {
    expect(tabKeyTarget("Enter", 1, 4)).toBeNull();
    expect(tabKeyTarget("a", 1, 4)).toBeNull();
  });

  it("one tab has nowhere to go", () => {
    expect(tabKeyTarget("ArrowRight", 0, 1)).toBeNull();
    expect(tabKeyTarget("End", 0, 1)).toBeNull();
  });
});
