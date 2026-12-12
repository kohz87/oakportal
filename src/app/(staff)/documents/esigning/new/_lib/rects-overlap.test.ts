import { describe, expect, it } from "vitest";
import { rectsOverlap } from "./rects-overlap";

const box = { x: 0.1, y: 0.1, width: 0.2, height: 0.1 };

describe("rectsOverlap", () => {
  it("is true only when the boxes share some ground", () => {
    expect(rectsOverlap(box, { ...box, x: 0.2 })).toBe(true);
    expect(rectsOverlap(box, { ...box, x: 0.3 })).toBe(false);
    expect(rectsOverlap(box, { ...box, y: 0.2 })).toBe(false);
  });
});
