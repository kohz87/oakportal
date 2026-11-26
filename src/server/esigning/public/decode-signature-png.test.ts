import { describe, expect, it } from "vitest";
import { decodeSignaturePng } from "./decode-signature-png";

const PNG_HEADER = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]).toString("base64");

describe("decodeSignaturePng", () => {
  it("accepts a PNG data URL", () => {
    expect(decodeSignaturePng("data:image/png;base64," + PNG_HEADER).byteLength).toBe(12);
  });
  it("rejects other data types and non-PNG bytes", () => {
    expect(() => decodeSignaturePng("data:image/jpeg;base64," + PNG_HEADER)).toThrow();
    expect(() => decodeSignaturePng("data:image/png;base64," + Buffer.from("hello").toString("base64"))).toThrow();
  });
});
