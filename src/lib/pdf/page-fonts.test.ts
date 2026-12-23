import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { wrapDocumentHtml } from "@/server/generation/wrap-document-html";
import { DOCUMENT_FONTS, FONT_KEYS, type FontKey } from "@/lib/templates/letter/document-fonts";
import { readPdfFonts } from "../../../tests/helpers/read-pdf-fonts";
import { withoutInstalledFonts } from "../../../tests/helpers/without-installed-fonts";
import { chromePath } from "./chrome-path";
import { htmlToPdf, type HtmlToPdfInput } from "./html-to-pdf";

const FORMAT = { pageSize: "A4" as const, margins: { top: 25, right: 20, bottom: 25, left: 20 } };
const page = (font: FontKey) => ({ font, sizePt: 10, lineHeight: 1.15, afterPt: 0 });
const print = (input: Pick<HtmlToPdfInput, "html" | "header" | "footer">) => withoutInstalledFonts(async () => (await readPdfFonts(await htmlToPdf({ ...FORMAT, ...input }))).fonts);

// The real Chrome, on a machine that has none of the document fonts of its own.
describe.skipIf(!existsSync(chromePath()))("the fonts of a PDF where none is installed", () => {
  it("are inside the page, every one of the list", async () => {
    const words = FONT_KEYS.map((key) => '<p><span style="font-family:' + DOCUMENT_FONTS[key].stack + '">ZZ ' + key + "</span></p>").join("");
    expect(await print({ html: wrapDocumentHtml(words, page("arial")) })).toEqual(FONT_KEYS.map((key) => DOCUMENT_FONTS[key].files).sort().map((name) => expect.stringContaining(name)));
  }, 60_000);

  // The words of the page are all in Times, so the font of the bands can only come from the bands.
  it.each(FONT_KEYS)("are those of the page in the letterhead too: %s", async (key) => {
    const other = key === "times" ? "arial" : "times";
    const html = wrapDocumentHtml('<p><span style="font-family:' + DOCUMENT_FONTS[other].stack + '">ZZ words</span></p>', page(key));
    const { files } = DOCUMENT_FONTS[key];
    const fonts = await print({ html, header: "<p>ZZ <strong>head</strong> <em>line</em> <strong><em>both</em></strong></p>", footer: "<p>ZZ foot</p>" });
    expect(fonts.filter((name) => name.startsWith(files))).toHaveLength(4);
    expect(fonts.filter((name) => !name.startsWith(files))).toEqual([DOCUMENT_FONTS[other].files]);
  }, 60_000);
});
