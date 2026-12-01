import { describe, expect, it } from "vitest";
import { toolbarPlacement } from "./toolbar-placement";

const page = { width: 600, height: 800 };
const bar = { width: 220, height: 40 };

describe("toolbarPlacement", () => {
  it("goes above a field with room over it, lined up with its left edge", () => {
    expect(toolbarPlacement({ x: 0.1, y: 0.5, width: 0.3, height: 0.07 }, page, bar)).toEqual({ vertical: "above", left: 60 });
  });

  it("flips below a field at the top of the page", () => {
    expect(toolbarPlacement({ x: 0.1, y: 0.01, width: 0.3, height: 0.07 }, page, bar).vertical).toBe("below");
  });

  it("goes inside the field when there is no room above or below", () => {
    expect(toolbarPlacement({ x: 0, y: 0.02, width: 1, height: 0.95 }, page, bar).vertical).toBe("inside");
  });

  it("is pulled back from the right edge of the page", () => {
    expect(toolbarPlacement({ x: 0.9, y: 0.5, width: 0.09, height: 0.05 }, page, bar).left).toBe(380);
  });

  it("never goes off the left edge, even on a page narrower than the bar", () => {
    expect(toolbarPlacement({ x: 0.5, y: 0.5, width: 0.2, height: 0.05 }, { width: 200, height: 800 }, bar).left).toBe(0);
    expect(toolbarPlacement({ x: 0, y: 0.5, width: 0.2, height: 0.05 }, page, bar).left).toBe(0);
  });
});
