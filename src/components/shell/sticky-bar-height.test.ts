import { describe, expect, it } from "vitest";
import { stickyBarHeight } from "./sticky-bar-height";

describe("stickyBarHeight", () => {
  it("is the bar's height while it is sticky", () => {
    expect(stickyBarHeight("sticky", 66.4)).toBe(66);
  });
  it("is 0 once the bar scrolls with the page", () => {
    expect(stickyBarHeight("static", 66)).toBe(0);
  });
});
