import { describe, expect, it } from "vitest";
import { revealScrollTop } from "./reveal-scroll-top";

describe("revealScrollTop", () => {
  it("scrolls down just enough for a row below the view", () => {
    expect(revealScrollTop(0, 260, 250, 36)).toBe(26);
  });
  it("scrolls up to a row above the view", () => {
    expect(revealScrollTop(100, 260, 64, 36)).toBe(64);
  });
  it("leaves the scroll alone for a row already in view", () => {
    expect(revealScrollTop(40, 260, 100, 36)).toBe(40);
  });
});
