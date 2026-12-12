import { describe, expect, it } from "vitest";
import { priorityScrollLeft } from "./priority-scroll-left";

describe("priorityScrollLeft", () => {
  it("leaves a visible tab alone", () => {
    expect(priorityScrollLeft(40, 0, 300, 100, 80, 0)).toBe(40);
  });
  it("scrolls right just enough for a tab cut off on the right", () => {
    expect(priorityScrollLeft(0, 0, 300, 280, 100, 0)).toBe(80);
  });
  it("scrolls left for a tab cut off on the left", () => {
    expect(priorityScrollLeft(200, 0, 300, -50, 80, 0)).toBe(150);
  });
  it("keeps a tab clear of the arrow at the right end by the inset", () => {
    // Ends exactly at the right edge (box 300): the arrow covers the last 44px, so move 44 further.
    expect(priorityScrollLeft(0, 0, 300, 220, 80, 44)).toBe(44);
  });
  it("keeps a tab clear of the arrow at the left end by the inset, never below zero", () => {
    expect(priorityScrollLeft(200, 0, 300, 0, 80, 44)).toBe(156);
    expect(priorityScrollLeft(20, 0, 300, 0, 80, 44)).toBe(0);
  });
  it("leaves a tab alone that is already clear of both arrows", () => {
    expect(priorityScrollLeft(40, 0, 300, 60, 100, 44)).toBe(40);
  });
  it("lines a tab wider than the strip up with its left edge", () => {
    expect(priorityScrollLeft(0, 0, 100, 30, 150, 0)).toBe(30);
  });
});
