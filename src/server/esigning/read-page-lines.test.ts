import { degrees, PDFDocument, StandardFonts } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { makePdfBytes } from "../../../tests/integration/helpers/make-pdf-bytes";
import { readPageLines } from "./read-page-lines";

describe("readPageLines", () => {
  it("reads text with its position from the top-left of an A4-size page", { timeout: 120_000 }, async () => {
    // Made-up text. Drawn at y=700 in PDF points from the bottom, so about 142 from the top of an 842-point page.
    const pages = await readPageLines(await makePdfBytes(["ZZ UX TEST Signature block"]));
    expect(pages).toHaveLength(1);
    expect(pages[0]!.width).toBe(595);
    expect(pages[0]!.height).toBe(842);
    const line = pages[0]!.lines[0]!;
    expect(line.text).toBe("ZZ UX TEST Signature block");
    expect(line.y).toBeGreaterThan(130);
    expect(line.y).toBeLessThan(155);
  });

  it("numbers the pages and keeps only the last maxPages", { timeout: 120_000 }, async () => {
    const pages = await readPageLines(await makePdfBytes(["One", "Two", "Three"]), 2);
    expect(pages.map((page) => page.pageNumber)).toEqual([2, 3]);
    expect(pages[1]!.lines[0]!.text).toBe("Three");
  });

  it("reports a page rotated by 90 degrees with its width and height swapped", { timeout: 120_000 }, async () => {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const page = doc.addPage([595, 842]);
    page.setRotation(degrees(90));
    page.drawText("ZZ UX TEST Rotated", { x: 50, y: 700, size: 14, font });
    const pages = await readPageLines(await doc.save());
    expect(pages[0]!.width).toBe(842);
    expect(pages[0]!.height).toBe(595);
  });

  it("returns no lines for a page with no text", { timeout: 120_000 }, async () => {
    const pages = await readPageLines(await makePdfBytes([""]));
    expect(pages[0]!.lines).toEqual([]);
  });
});
