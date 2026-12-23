import puppeteer from "puppeteer-core";
import { fontFaceCss } from "@/lib/pdf-fonts/font-face-css";
import { DOCUMENT_FONTS } from "@/lib/templates/letter/document-fonts";
import { pageFontOf } from "@/lib/templates/page-font-of";
import { chromePath } from "./chrome-path";
import { embedPageFont } from "./embed-page-font";
import { htmlBand } from "./html-band";
import { reportChromeMissing } from "./report-chrome-missing";

export type HtmlToPdfInput = {
  html: string;
  pageSize: "A4" | "LETTER";
  // Millimetres.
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
    const page = await browser.newPage();
    page.setDefaultTimeout(RENDER_TIMEOUT_MS);
    page.setDefaultNavigationTimeout(RENDER_TIMEOUT_MS);
    // Templates are plain documents: no scripts, and nothing may be fetched except inline data: URLs.
    await page.setJavaScriptEnabled(false);
    await page.setRequestInterception(true);
    page.on("request", (request) => {
      const url = request.url();
      if (url.startsWith("data:") || url === "about:blank") void request.continue();
      else void request.abort();
    });
    await page.setContent(embedPageFont(input.html), { waitUntil: "load", timeout: RENDER_TIMEOUT_MS });
    const bandMargins = input.oldBands ? null : input.margins;
    const font = pageFontOf(input.html);
    const hasBands = Boolean(input.header || input.footer);
    const bandFont = hasBands && typeof font !== "string" ? { stack: DOCUMENT_FONTS[font.font].stack, css: fontFaceCss(font.font) } : null;
    // Chrome prints the bands at once and does not wait for a font in them. One the page has loaded, from the very same file, is there already.
    if (bandFont) await page.evaluate(async () => void (await Promise.all([...document.fonts].map((face) => face.load().catch(() => null)))));
    const pdf = await page.pdf({
      format: input.pageSize === "LETTER" ? "Letter" : "A4",
      printBackground: true,
      timeout: RENDER_TIMEOUT_MS,
      displayHeaderFooter: hasBands,
      headerTemplate: input.header ? htmlBand(input.header, bandMargins, bandFont) : "<span></span>",
      footerTemplate: input.footer ? htmlBand(input.footer, bandMargins, bandFont) : "<span></span>",
      margin: {
        top: input.margins.top + "mm",
        right: input.margins.right + "mm",
        bottom: input.margins.bottom + "mm",
        left: input.margins.left + "mm",
      },
    });
    return new Uint8Array(pdf);
  } finally {
    await browser.close();
  }
}
