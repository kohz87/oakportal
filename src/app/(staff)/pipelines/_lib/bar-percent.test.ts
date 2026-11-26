import { describe, expect, it } from "vitest";
import { barPercent } from "./bar-percent";

describe("barPercent", () => {
  it("scales a value against the largest one", () => {
    expect(barPercent(2, 8)).toBe(25);
    expect(barPercent(8, 8)).toBe(100);
  });

  it("is zero when there is nothing to show", () => {
    expect(barPercent(0, 8)).toBe(0);
    expect(barPercent(3, 0)).toBe(0);
  });
});
