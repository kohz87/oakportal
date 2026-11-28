import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { encodeRgbaPng } from "./encode-rgba-png";
import { rejectBlankSignature } from "./reject-blank-signature";

function png(inkPixels: number): Uint8Array {
  const px = new Uint8Array(600 * 180 * 4);
  for (let i = 0; i < inkPixels; i += 1) {
    px[i * 4 + 2] = 90;
    px[i * 4 + 3] = 255;
  }
  return encodeRgbaPng(600, 180, px);
}

describe("rejectBlankSignature", () => {
  it("refuses a fully transparent 600x180 canvas", () => {
    expect(() => rejectBlankSignature(png(0))).toThrow(ValidationError);
  });
  it("refuses a speck of ink", () => {
    expect(() => rejectBlankSignature(png(5))).toThrow(/blank/);
  });
  it("accepts a real stroke", () => {
    expect(() => rejectBlankSignature(png(400))).not.toThrow();
  });
});
