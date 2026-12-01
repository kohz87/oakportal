import { describe, expect, it } from "vitest";
import { priorityScrollLeft } from "./priority-scroll-left";

describe("priorityScrollLeft", () => {
  it("leaves a visible tab alone", () => {
    expect(priorityScrollLeft(40, 0, 300, 100, 80)).toBe(40);
  });
  it("scrolls right just enough for a tab cut off on the right", () => {
    expect(priorityScrollLeft(0, 0, 300, 280, 100)).toBe(80);
  });
  it("scrolls left for a tab cut off on the left", () => {
    expect(priorityScrollLeft(200, 0, 300, -50, 80)).toBe(150);
  });
  it("lines a tab wider than the strip up with its left edge", () => {
    expect(priorityScrollLeft(0, 0, 100, 30, 150)).toBe(30);
  });
});
