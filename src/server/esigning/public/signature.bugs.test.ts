import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { decodeSignaturePng, MAX_SIGNATURE_BYTES } from "./decode-signature-png";
import { encodeRgbaPng } from "./encode-rgba-png";
import { rejectBlankSignature } from "./reject-blank-signature";

// Bugs: a tap with no stroke was accepted as a signature (162ce5ce); the signature upload took any bytes (d3ebfcea).
function png(inkPixels: number, alpha = 255): Uint8Array {
  const px = new Uint8Array(100 * 40 * 4);
  for (let i = 0; i < inkPixels; i += 1) {
    px[i * 4 + 2] = 90;
    px[i * 4 + 3] = alpha;
  }
  return encodeRgbaPng(100, 40, px);
}

describe("rejectBlankSignature", () => {
  it("refuses fewer than 30 visible pixels and accepts 30 or more", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 400 }), (ink) => {
        if (ink < 30) expect(() => rejectBlankSignature(png(ink))).toThrow(ValidationError);
        else expect(() => rejectBlankSignature(png(ink))).not.toThrow();
      }),
      { numRuns: 60 },
    );
  });

  it("does not count faint pixels as ink", () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 31 }), (alpha) => {
      expect(() => rejectBlankSignature(png(400, alpha))).toThrow(ValidationError);
    }), { numRuns: 20 });
  });
});

describe("decodeSignaturePng", () => {
  it("refuses anything that is not a PNG data URL, and any bytes that do not start with the PNG header", () => {
    fc.assert(
      fc.property(fc.uint8Array({ minLength: 1, maxLength: 64 }), (bytes) => {
        const url = "data:image/png;base64," + Buffer.from(bytes).toString("base64");
        if (bytes[0] === 0x89 && bytes[1] === 0x50) return;
        expect(() => decodeSignaturePng(url)).toThrow(ValidationError);
      }),
    );
    expect(() => decodeSignaturePng("data:image/jpeg;base64,AAAA")).toThrow(ValidationError);
    expect(() => decodeSignaturePng("data:image/png;base64,")).toThrow(ValidationError);
  });

  it("refuses a real PNG over the size cap and returns a real one within it", () => {
    const good = png(100);
    expect(decodeSignaturePng("data:image/png;base64," + Buffer.from(good).toString("base64"))).toEqual(good);
    const big = new Uint8Array(MAX_SIGNATURE_BYTES + 1);
    big.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    expect(() => decodeSignaturePng("data:image/png;base64," + Buffer.from(big).toString("base64"))).toThrow(ValidationError);
  });
});
