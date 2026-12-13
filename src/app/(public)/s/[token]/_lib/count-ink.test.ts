import { describe, expect, it } from "vitest";
import { countInk } from "./count-ink";

describe("countInk", () => {
  it("counts pixels whose alpha is 32 or more", () => {
    // Four pixels: transparent, alpha 31 (not ink), alpha 32 (ink), opaque (ink).
    const rgba = new Uint8ClampedArray([0, 0, 0, 0, 0, 0, 0, 31, 0, 0, 0, 32, 0, 0, 0, 255]);
    expect(countInk(rgba)).toBe(2);
  });

  it("is zero for an empty picture", () => {
    expect(countInk(new Uint8ClampedArray(0))).toBe(0);
  });
});
