import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { encodeRgbaPng } from "./encode-rgba-png";
import { normaliseSignaturePng } from "./normalise-signature-png";
import { encodePngChunk } from "./png-chunk";
import { readPngChunks } from "./read-png-chunks";
import { UPNG } from "./upng";

// Made-up pixels: a solid ink colour with alternating alpha, so a round trip can be checked exactly.
function pixels(width: number, height: number): Uint8Array {
  const out = new Uint8Array(width * height * 4);
  for (let i = 0; i < out.length; i += 4) {
    out[i] = 20;
    out[i + 1] = 40;
    out[i + 2] = 160;
    out[i + 3] = (i / 4) % 2 === 0 ? 255 : 128;
  }
  return out;
}

function pngOf(width: number, height: number): Uint8Array {
  return encodeRgbaPng(width, height, pixels(width, height));
}

// Inserts one chunk straight after IHDR (8-byte signature + 25-byte IHDR chunk).
function withChunkAfterHeader(png: Uint8Array, type: string): Uint8Array {
  const extra = encodePngChunk({ type, data: new Uint8Array(26) });
  const headerEnd = 33;
  const out = new Uint8Array(png.byteLength + extra.byteLength);
  out.set(png.subarray(0, headerEnd), 0);
  out.set(extra, headerEnd);
  out.set(png.subarray(headerEnd), headerEnd + extra.byteLength);
  return out;
}

describe("normaliseSignaturePng", () => {
  it("passes a small PNG and re-encodes it as RGBA with the same pixels", () => {
    const output = normaliseSignaturePng(pngOf(4, 3));
    const image = UPNG.decode(output.buffer.slice(0) as ArrayBuffer);
    expect(image.width).toBe(4);
    expect(image.height).toBe(3);
    expect(image.ctype).toBe(6);
    expect(new Uint8Array(UPNG.toRGBA8(image)[0]!)).toEqual(pixels(4, 3));
    expect(readPngChunks(output).map((chunk) => chunk.type)).toEqual(["IHDR", "IDAT", "IEND"]);
  });

  it("accepts the largest allowed size", () => {
    expect(() => normaliseSignaturePng(pngOf(2000, 1000))).not.toThrow();
  });

  it("refuses dimensions over the cap", () => {
    expect(() => normaliseSignaturePng(pngOf(2001, 1))).toThrow(ValidationError);
    expect(() => normaliseSignaturePng(pngOf(1, 1001))).toThrow(ValidationError);
  });

  it("refuses APNG animation chunks", () => {
    for (const type of ["acTL", "fcTL", "fdAT"]) {
      expect(() => normaliseSignaturePng(withChunkAfterHeader(pngOf(2, 2), type))).toThrow(ValidationError);
    }
  });

  it("refuses truncated and garbage input", () => {
    const png = pngOf(2, 2);
    expect(() => normaliseSignaturePng(png.subarray(0, png.byteLength - 20))).toThrow(ValidationError);
    expect(() => normaliseSignaturePng(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]))).toThrow(ValidationError);
    expect(() => normaliseSignaturePng(new Uint8Array(0))).toThrow(ValidationError);
  });
});
