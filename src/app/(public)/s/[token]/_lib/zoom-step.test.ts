import { describe, expect, it } from "vitest";
import { zoomStep } from "./zoom-step";

describe("zoomStep", () => {
  it("moves one level in and out", () => {
    expect(zoomStep(1, "in")).toBe(1.25);
    expect(zoomStep(1, "out")).toBe(0.75);
  });

  it("stops at the ends", () => {
    expect(zoomStep(0.5, "out")).toBe(0.5);
    expect(zoomStep(3, "in")).toBe(3);
  });
});
