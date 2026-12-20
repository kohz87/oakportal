import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { encodeRgbaPng } from "@/server/esigning/public/encode-rgba-png";
import { encodePngChunk } from "@/server/esigning/public/png-chunk";
import { checkSignatureAnswer } from "./check-signature-answer";

const AGAIN = "Draw, type or upload your signature again.";

// A small drawn-looking picture: a block of opaque ink.
function inkPng(width = 20, height = 20): Uint8Array {
  const rgba = new Uint8Array(width * height * 4);
  for (let i = 3; i < rgba.length; i += 4) rgba[i] = 255;
  return encodeRgbaPng(width, height, rgba);
}

function dataUrl(bytes: Uint8Array): string {
  return "data:image/png;base64," + Buffer.from(bytes).toString("base64");
}

// Adds an animation chunk right after the header, the way an animated PNG would carry one.
function withChunkAfterHeader(png: Uint8Array, type: string): Uint8Array {
  const extra = encodePngChunk({ type, data: new Uint8Array(26) });
  const headerEnd = 33;
  const out = new Uint8Array(png.byteLength + extra.byteLength);
  out.set(png.subarray(0, headerEnd), 0);
  out.set(extra, headerEnd);
  out.set(png.subarray(headerEnd), headerEnd + extra.byteLength);
  return out;
}

describe("checkSignatureAnswer", () => {
  it("a typed name passes", () => {
    expect(checkSignatureAnswer("  Made Up Name  ", true)).toEqual({ value: "Made Up Name", error: null });
  });

  it("a typed name over 200 is refused", () => {
    expect(checkSignatureAnswer("x".repeat(201), false).error).not.toBeNull();
  });

  it("a valid PNG data URL is stored normalised", () => {
    const result = checkSignatureAnswer(dataUrl(inkPng()), false);
    expect(result.error).toBeNull();
    expect(result.value).toMatch(/^data:image\/png;base64,/);
  });

  it("a JPEG data URL is refused", () => {
    expect(checkSignatureAnswer("data:image/jpeg;base64,/9j/AA==", false).error).toBe(AGAIN);
  });

  it("an SVG data URL is refused", () => {
    expect(checkSignatureAnswer("data:image/svg+xml;base64,PHN2Zz4=", false).error).toBe(AGAIN);
  });

  it("bytes that are not a PNG are refused", () => {
    expect(checkSignatureAnswer("data:image/png;base64," + Buffer.from("hello there").toString("base64"), false).error).toBe(AGAIN);
  });

  it("an oversize PNG (> 512 KB) is refused", () => {
    const side = 600;
    const big = encodeRgbaPng(side, side, new Uint8Array(randomBytes(side * side * 4)));
    expect(big.byteLength).toBeGreaterThan(512 * 1024);
    expect(checkSignatureAnswer(dataUrl(big), false).error).toBe(AGAIN);
  });

  it("a blank canvas is refused", () => {
    const blank = encodeRgbaPng(20, 20, new Uint8Array(20 * 20 * 4));
    expect(checkSignatureAnswer(dataUrl(blank), false).error).toBe(AGAIN);
  });

  it("an animated PNG is refused", () => {
    expect(checkSignatureAnswer(dataUrl(withChunkAfterHeader(inkPng(), "acTL")), false).error).toBe(AGAIN);
  });

  it("blank input gives the required message when required", () => {
    expect(checkSignatureAnswer("   ", true).error).toBe("Sign to continue.");
    expect(checkSignatureAnswer("   ", false).error).toBeNull();
  });
});
