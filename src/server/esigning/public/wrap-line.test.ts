import { describe, expect, it } from "vitest";
import type { PdfFontSet } from "@/lib/pdf-fonts";
import { visualSegments } from "@/lib/pdf-fonts/visual-segments";
import { wrapLine } from "./wrap-line";

// Ten points a character, so a row holds 49; direction marks take no room.
const fonts = { measure: (text: string) => text.replace(/[\u200E\u200F\u2068\u2069]/g, "").length * 10 } as unknown as PdfFontSet;
const filler = Array.from({ length: 6 }, () => "مرحبا").join(" ");

describe("wrapLine with a right-to-left value", () => {
  it.each([
    // The words of the second row as they should read from the left: the last word of the value first.
    ["an Arabic word", filler + " مرحبا شركة ABC Pte Ltd عقد", ["عقد", "ABC", "شركة"]],
    ["a Latin word", filler + " مر ABC Pte Ltd شركة DEF عقد", ["عقد", "DEF", "شركة", "ABC"]],
  ])("keeps the value right to left on a second row that starts with %s", (_name, value, fromLeft) => {
    const rows = wrapLine(fonts, "Envelope: \u2068" + value + "\u2069", 10);
    expect(rows).toHaveLength(2);
    const drawn = visualSegments(rows[1].trim(), "ltr").map((s) => s.text).join("|");
    const places = fromLeft.map((word) => drawn.indexOf(word));
    expect(places).not.toContain(-1);
    expect(places).toEqual([...places].sort((a, b) => a - b));
  });
});

// Read from the rows themselves: pdf.js drops the leading spaces of a drawn row, so the PDF cannot show an indent.
describe("wrapLine continuation rows", () => {
  it("start where the first row does, between words and inside a long word", () => {
    for (const value of ["build ".repeat(30).trim(), "Hash: " + "a".repeat(130)]) {
      const rows = wrapLine(fonts, value, 10);
      expect(rows.length).toBeGreaterThan(1);
      for (const row of rows) expect(row).toBe(row.trimStart());
    }
  });
});
