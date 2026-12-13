import { describe, expect, it } from "vitest";
import { zoomReducer } from "./zoom-reducer";

describe("zoomReducer", () => {
  it("steps in and out", () => {
    expect(zoomReducer(1, "in")).toBe(1.25);
    expect(zoomReducer(2, "out")).toBe(1.75);
  });

  it("fit returns to the fitted width", () => {
    expect(zoomReducer(2.5, "fit")).toBe(1);
  });

  it("stops at the ends", () => {
    expect(zoomReducer(1, "out")).toBe(0.75);
    expect(zoomReducer(0.5, "out")).toBe(0.5);
    expect(zoomReducer(3, "in")).toBe(3);
  });
});
