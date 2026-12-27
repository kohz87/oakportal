import puppeteer from "puppeteer-core";
import { fontFaceCss } from "@/lib/pdf-fonts/font-face-css";
import { bandFont } from "@/lib/templates/letter/band-font";
import { DOCUMENT_FONTS } from "@/lib/templates/letter/document-fonts";
import { pageFontOf } from "@/lib/templates/page-font-of";
import { marginsInPage } from "@/lib/templates/margins/margins-in-page";
import { printedTextWidth } from "@/lib/templates/sheets/printed-text-width";
import { bandRoom } from "./band-room";
import { chromePath } from "./chrome-path";
import { embedPageFont } from "./embed-page-font";
import { openPlainPage } from "./open-plain-page";
import { holdCellEnds } from "./hold-cell-ends";
import { htmlBand } from "./html-band";
import { reportChromeMissing } from "./report-chrome-missing";
import { runOnLines } from "./run-on-lines";
import { setHeadings } from "./set-headings";
import { setJustified } from "./set-justified";
import { setLongWords } from "./set-long-words";
import { setTabs } from "./set-tabs";

export type HtmlToPdfInput = {
  html: string;
  pageSize: "A4" | "LETTER";
  // Millimetres: the workspace's margins, where the letterhead stands. The text has them too, unless the page has margins of its own (margins-in-page.ts).
  margins: { top: number; right: number; bottom: number; left: number };
  // Letterhead bands (sanitized HTML, images as data URIs), repeated on every page.
  header?: string;
  footer?: string;
  // True for a document from before the bands stood in line with the text: it keeps its look.
  oldBands?: boolean;
};

const RENDER_TIMEOUT_MS = 30_000;
const LAUNCH_ARGS = ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"];

// Renders an HTML document to PDF with headless Chromium. The browser is always closed, even when
// rendering fails.
export async function htmlToPdf(input: HtmlToPdfInput): Promise<Uint8Array> {
  const executablePath = chromePath();
  const browser = await puppeteer.launch({ executablePath, headless: true, args: LAUNCH_ARGS }).catch((err: unknown) => {
    if (reportChromeMissing(executablePath)) throw new Error("Chrome was not found at " + executablePath + ". Set OAK_CHROME to a Chrome or Chromium binary.");
    throw err;
  });
  try {
    const page = await openPlainPage(browser, RENDER_TIMEOUT_MS);
    await page.setContent(embedPageFont(input.html), { waitUntil: "load", timeout: RENDER_TIMEOUT_MS });
    const bandMargins = input.oldBands ? null : input.margins;
    const font = pageFontOf(input.html);
    const hasBands = Boolean(input.header || input.footer);
    const bandKey = hasBands ? bandFont(font, input.oldBands === true) : null;
    const bandLook = bandKey ? { stack: DOCUMENT_FONTS[bandKey].stack, css: fontFaceCss(bandKey) } : null;
    // Chrome prints the bands at once and does not wait for a font in them. One the page has loaded, from the very same file, is there already.
    if (bandLook)
      await page.evaluate(async (css) => {
        if (css) document.head.append(Object.assign(document.createElement("style"), { textContent: css }));
        await Promise.all([...document.fonts].map((face) => face.load().catch(() => null)));
      }, typeof font === "string" ? bandLook.css : "");
    const own = marginsInPage(input.html);
    const text = { ...(own ?? input.margins) };
    const width = input.pageSize === "LETTER" ? 215.9 : 210;
    if (own && hasBands) {
      // As in Word, a letterhead that reaches further down than the margin moves the text; it never prints over it.
      const spare = await openPlainPage(browser, RENDER_TIMEOUT_MS);
      if (input.header) text.top = Math.max(own.top, await bandRoom(spare, [input.header, bandMargins, bandLook], width));
      if (input.footer) text.bottom = Math.max(own.bottom, await bandRoom(spare, [input.footer, bandMargins, bandLook], width));
    }
    const textWidth = printedTextWidth(input.pageSize, text, font);
    // Chrome cuts off what stands out into a side margin of its own, such as the first words of a hanging paragraph or the line of a table. A page with margins of its own has them inside the sheet instead,
    // and is told its width: Chrome makes the text a third of a millimetre wider than the paper leaves room for.
    if (own) await page.addStyleTag({ content: "main{width:" + textWidth + "mm;padding:0 " + text.right + "mm 0 " + text.left + "mm}" });
    await setLongWords(page, textWidth);
    if (input.html.includes("--oak-over")) await runOnLines(page, holdCellEnds.toString(), true, textWidth);
    await setHeadings(page, font);
    await setTabs(page, input.html, textWidth);
    await setJustified(page, input.html, textWidth);
    const pdf = await page.pdf({
      format: input.pageSize === "LETTER" ? "Letter" : "A4",
      printBackground: true,
      timeout: RENDER_TIMEOUT_MS,
      displayHeaderFooter: hasBands,
      headerTemplate: input.header ? htmlBand(input.header, bandMargins, bandLook) : "<span></span>",
      footerTemplate: input.footer ? htmlBand(input.footer, bandMargins, bandLook) : "<span></span>",
      margin: {
        top: text.top + "mm",
        right: own ? 0 : text.right + "mm",
        bottom: text.bottom + "mm",
        left: own ? 0 : text.left + "mm",
      },
    });
    return new Uint8Array(pdf);
  } finally {
    await browser.close();
  }
}
