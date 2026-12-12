import { describe, expect, it } from "vitest";
import { knockOutWhite } from "./knock-out-white";

describe("knockOutWhite", () => {
  it("clears white and near-white pixels and keeps black and mid grey", () => {
    const rgba = new Uint8ClampedArray([255, 255, 255, 255, 240, 238, 236, 255, 0, 0, 0, 255, 128, 128, 128, 255]);
    knockOutWhite(rgba);
    expect([rgba[3], rgba[7], rgba[11], rgba[15]]).toEqual([0, 0, 255, 255]);
  });

  it("changes only the alpha, and works in place", () => {
    const rgba = new Uint8ClampedArray([250, 250, 250, 255]);
    knockOutWhite(rgba);
    expect(Array.from(rgba)).toEqual([250, 250, 250, 0]);
  });
});
