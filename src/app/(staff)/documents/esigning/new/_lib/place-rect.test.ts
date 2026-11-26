import { describe, expect, it } from "vitest";
import { placeRect } from "./place-rect";

const round = (value: number) => Math.round(value * 1e6) / 1e6;
const rounded = (rect: { x: number; y: number; width: number; height: number }) => ({ x: round(rect.x), y: round(rect.y), width: round(rect.width), height: round(rect.height) });

describe("placeRect", () => {
  it("centres the new box on the click", () => {
    expect(rounded(placeRect(0.5, 0.5, { width: 0.2, height: 0.1 }))).toEqual({ x: 0.4, y: 0.45, width: 0.2, height: 0.1 });
  });

  it("pulls a box clicked near the edge back onto the page", () => {
    const corner = placeRect(0.01, 0.99, { width: 0.2, height: 0.1 });
    expect(corner.x).toBe(0);
    expect(corner.y).toBeCloseTo(0.9);
  });
});
