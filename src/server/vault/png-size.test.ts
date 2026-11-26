import { describe, expect, it } from "vitest";
import { makePngBytes } from "../../../tests/integration/helpers/make-png-bytes";
import { readPngSize } from "./png-size";

describe("readPngSize", () => {
  it("reads width and height from the IHDR chunk", () => {
    expect(readPngSize(makePngBytes(640, 480))).toEqual({ width: 640, height: 480 });
  });

  it("returns null for bytes that are not a PNG", () => {
    expect(readPngSize(new TextEncoder().encode("GIF89a-not-a-png-header-at-all"))).toBeNull();
  });
});
