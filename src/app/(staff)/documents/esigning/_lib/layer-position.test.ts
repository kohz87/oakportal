import { describe, expect, it } from "vitest";
import { layerPosition } from "./layer-position";

describe("layerPosition", () => {
  it("sits 4px below the button when there is room", () => {
    expect(
      layerPosition(
        { top: 100, bottom: 130, left: 50 },
        { width: 200, height: 100 },
        { width: 1000, height: 800 },
      ),
    ).toEqual({ top: 134, left: 50 });
  });

  it("moves above the button when there is no room below", () => {
    expect(
      layerPosition(
        { top: 700, bottom: 730, left: 50 },
        { width: 200, height: 100 },
        { width: 1000, height: 800 },
      ),
    ).toEqual({ top: 596, left: 50 });
  });

  it("keeps the layer inside the right edge", () => {
    expect(
      layerPosition(
        { top: 100, bottom: 130, left: 900 },
        { width: 200, height: 100 },
        { width: 1000, height: 800 },
      ),
    ).toEqual({ top: 134, left: 792 });
  });

  it("keeps a wide layer inside a phone-width screen", () => {
    expect(
      layerPosition(
        { top: 100, bottom: 130, left: 300 },
        { width: 320, height: 100 },
        { width: 390, height: 800 },
      ),
    ).toEqual({ top: 134, left: 62 });
  });

  it("stays on screen when there is room neither above nor below", () => {
    expect(
      layerPosition(
        { top: 80, bottom: 110, left: 0 },
        { width: 100, height: 150 },
        { width: 800, height: 200 },
      ),
    ).toEqual({ top: 42, left: 8 });
  });
});
