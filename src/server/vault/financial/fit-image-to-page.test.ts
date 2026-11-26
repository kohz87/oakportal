import { describe, expect, it } from "vitest";
import { fitImageToPage } from "./fit-image-to-page";

describe("fitImageToPage", () => {
  it("keeps a small image at its own size, centred", () => {
    const placed = fitImageToPage(200, 100);
    expect(placed.width).toBe(200);
    expect(placed.height).toBe(100);
    expect(placed.x).toBeCloseTo((595.28 - 200) / 2);
  });

  it("scales a large image down to fit the margins", () => {
    const placed = fitImageToPage(2000, 1000);
    expect(placed.width).toBeCloseTo(523.28);
    expect(placed.height).toBeCloseTo(261.64, 1);
    expect(placed.y + placed.height).toBeLessThanOrEqual(841.89 - 36 + 0.01);
  });
});
