import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { chromePath } from "./chrome-path";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { wrapDocumentHtml } from "@/server/generation/wrap-document-html";
import { htmlToPdf } from "./html-to-pdf";

// Smoke test: needs a Chromium binary (OAK_CHROME or the default path). Skipped when it is not there.
const hasChrome = existsSync(chromePath());

describe("htmlToPdf", () => {
  it.runIf(hasChrome)("renders a PDF that starts with the PDF header", async () => {
    const bytes = await htmlToPdf({
      html: "<!doctype html><html><body><p>Smoke test</p></body></html>",
      pageSize: "A4",
      margins: { top: 25, right: 20, bottom: 25, left: 20 },
    });
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
  }, 120000);

  // Regression: the letterhead stood 15 mm left of the text. The level figures are other glyphs, and must still read as figures.
  it.runIf(hasChrome)("puts the letterhead in line with the text, and keeps dates and amounts readable", async () => {
    const words = "31 Dec 2026, S$2,400.00, 0123456789";
    const bytes = await htmlToPdf({
      html: wrapDocumentHtml("<p>" + words + "</p>", "gelasio"),
      pageSize: "A4",
      margins: { top: 25, right: 20, bottom: 25, left: 20 },
      header: "<p>ZZ Letterhead</p>",
    });
    const page = await (await getDocument({ data: bytes }).promise).getPage(1);
    const items = (await page.getTextContent()).items.flatMap((item) => ("str" in item && item.str.trim() ? [{ text: item.str, left: item.transform[4] as number }] : []));
    const left = (text: string) => items.find((item) => item.text === text)!.left;
    expect(Math.abs(left("ZZ Letterhead") - left(words))).toBeLessThan(1);
  }, 120000);
});
