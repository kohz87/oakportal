import { describe, expect, it } from "vitest";
import { moveRect } from "./move-rect";

const round = (value: number) => Math.round(value * 1e6) / 1e6;
const rounded = (rect: { x: number; y: number; width: number; height: number }) => ({ x: round(rect.x), y: round(rect.y), width: round(rect.width), height: round(rect.height) });

describe("moveRect", () => {
  it("moves by the offset", () => {
    expect(rounded(moveRect({ x: 0.2, y: 0.2, width: 0.3, height: 0.1 }, 0.1, -0.05))).toEqual({
      x: 0.3,
      y: 0.15,
      width: 0.3,
      height: 0.1,
    });
  });

  it("keeps the box on the page", () => {
    const moved = moveRect({ x: 0.6, y: 0.9, width: 0.3, height: 0.2 }, 0.5, 0.5);
    expect(moved.x).toBeCloseTo(0.7);
    expect(moved.y).toBeCloseTo(0.8);
    const back = moveRect({ x: 0.1, y: 0.1, width: 0.2, height: 0.2 }, -1, -1);
    expect(back.x).toBe(0);
    expect(back.y).toBe(0);
  });
});
