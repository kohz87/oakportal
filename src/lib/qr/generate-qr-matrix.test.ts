import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { generateQrMatrix } from "./generate-qr-matrix";

const URL = "https://sign.example.test/verify/OAK-TEST-0001";
// SHA-256 of the modules (row by row, "1" dark) for URL, computed by running Oakcloud's original lib/qr-matrix.ts once in a
// scratch folder outside the repository. The port must give the same modules.
const ORIGINAL_MODULES_SHA256 = "d2031da408433d6efb20df9df5931b2daf74aedebd4ebbdd444392d3c2ec2425";

describe("generateQrMatrix", () => {
  it("is 41 modules square (Version 6)", () => {
    const m = generateQrMatrix(URL);
    expect(m.size).toBe(41);
    expect(m.modules).toHaveLength(41);
    expect(m.modules.every((row) => row.length === 41)).toBe(true);
  });
  it("draws the three finder patterns at the corners: 7x7 ring, light gap, 3x3 centre", () => {
    const { modules: m } = generateQrMatrix(URL);
    const corners: [number, number][] = [[0, 0], [34, 0], [0, 34]]; // [left, top] of each 7x7 finder
    for (const [left, top] of corners) {
      for (let i = 0; i < 7; i += 1) {
        expect(m[top][left + i]).toBe(true);
        expect(m[top + 6][left + i]).toBe(true);
        expect(m[top + i][left]).toBe(true);
        expect(m[top + i][left + 6]).toBe(true);
      }
      expect(m[top + 1][left + 1]).toBe(false);
      expect(m[top + 3][left + 3]).toBe(true);
      expect(m[top + 2][left + 2]).toBe(true);
    }
  });
  it("gives the same matrix for the same input", () => {
    expect(generateQrMatrix(URL)).toEqual(generateQrMatrix(URL));
  });
  it("accepts 106 bytes and throws for 107", () => {
    expect(() => generateQrMatrix("a".repeat(106))).not.toThrow();
    expect(() => generateQrMatrix("a".repeat(107))).toThrow(/too long/);
  });
  it("matches the Oakcloud original module for module", () => {
    const { modules } = generateQrMatrix(URL);
    const bits = modules.flat().map((dark) => (dark ? "1" : "0")).join("");
    expect(createHash("sha256").update(bits).digest("hex")).toBe(ORIGINAL_MODULES_SHA256);
  });
});
