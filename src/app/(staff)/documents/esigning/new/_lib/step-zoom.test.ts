import { describe, expect, it } from "vitest";
import { stepZoom, ZOOM_MAX, ZOOM_MIN } from "./step-zoom";

describe("stepZoom", () => {
  it("zooms in and out by a quarter", () => {
    expect(stepZoom(1, 1)).toBe(1.25);
    expect(stepZoom(1.5, -1)).toBe(1.25);
  });

  it("never goes below Fit or above the largest zoom", () => {
    expect(stepZoom(ZOOM_MIN, -1)).toBe(ZOOM_MIN);
    expect(stepZoom(ZOOM_MAX, 1)).toBe(ZOOM_MAX);
  });

  it("snaps a stray value back into range", () => {
    expect(stepZoom(0.4, 1)).toBe(ZOOM_MIN);
    expect(stepZoom(9, -1)).toBe(ZOOM_MAX);
  });
});
