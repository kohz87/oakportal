import { describe, expect, it } from "vitest";
import { resizeRect } from "./resize-rect";
import type { FieldRect } from "./field-rect";

const round = (value: number) => Math.round(value * 1e6) / 1e6;
const rounded = (rect: FieldRect) => ({ ...rect, x: round(rect.x), y: round(rect.y), width: round(rect.width), height: round(rect.height) });

describe("resizeRect", () => {
  it("grows from the bottom-right corner", () => {
    expect(rounded(resizeRect({ x: 0.1, y: 0.1, width: 0.2, height: 0.1 }, 0.05, 0.02, 0.04, 0.03))).toEqual({
      x: 0.1,
      y: 0.1,
      width: 0.25,
      height: 0.12,
    });
  });

  it("stops at the page edge and at the minimum size", () => {
    const edge = resizeRect({ x: 0.8, y: 0.9, width: 0.1, height: 0.05 }, 0.5, 0.5, 0.04, 0.03);
    expect(edge.width).toBeCloseTo(0.2);
    expect(edge.height).toBeCloseTo(0.1);
    const small = resizeRect({ x: 0.1, y: 0.1, width: 0.1, height: 0.1 }, -0.5, -0.5, 0.04, 0.03);
    expect(small.width).toBeCloseTo(0.04);
    expect(small.height).toBeCloseTo(0.03);
  });

  const box = { x: 0.3, y: 0.3, width: 0.2, height: 0.1 };

  it.each([
    ["nw", { x: 0.25, y: 0.28, width: 0.25, height: 0.12 }],
    ["ne", { x: 0.3, y: 0.28, width: 0.15, height: 0.12 }],
    ["sw", { x: 0.25, y: 0.3, width: 0.25, height: 0.08 }],
  ] as const)("keeps the opposite corner still when dragging %s", (corner, expected) => {
    expect(rounded(resizeRect(box, -0.05, -0.02, 0.04, 0.03, corner))).toEqual(expected);
  });

  it("stops at the near page edge and at the minimum size from the top left corner", () => {
    expect(rounded(resizeRect(box, -1, -1, 0.04, 0.03, "nw"))).toEqual({ x: 0, y: 0, width: 0.5, height: 0.4 });
    expect(rounded(resizeRect(box, 1, 1, 0.04, 0.03, "nw"))).toEqual({ x: 0.46, y: 0.37, width: 0.04, height: 0.03 });
  });
});
