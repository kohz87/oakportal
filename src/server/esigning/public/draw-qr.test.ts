import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { A4 } from "./certificate-cursor";
import { drawQr } from "./draw-qr";

async function blankPage() {
  const doc = await PDFDocument.create();
  return doc.addPage(A4);
}

describe("drawQr", () => {
  it("draws a short https address and returns true", async () => {
    expect(drawQr(await blankPage(), "https://sign.example.test/verify/OAK-TEST-0001", 400, 700, 64)).toBe(true);
  });
  it("returns false, without throwing, for an address too long for a QR code", async () => {
    const page = await blankPage();
    const long = "https://sign.example.test/verify/" + "x".repeat(200);
    expect(() => drawQr(page, long, 400, 700, 64)).not.toThrow();
    expect(drawQr(page, long, 400, 700, 64)).toBe(false);
  });
});
