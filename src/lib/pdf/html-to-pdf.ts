import puppeteer from "puppeteer-core";
import { chromePath } from "./chrome-path";
import { htmlBand } from "./html-band";

export type HtmlToPdfInput = {
  html: string;
  pageSize: "A4" | "LETTER";
  // Millimetres.
  margins: { top: number; right: number; bottom: number; left: number };
  // Letterhead bands (sanitized HTML, images as data URIs), repeated on every page.
  header?: string;
  footer?: string;
};

const LAUNCH_ARGS = ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"];

// Renders an HTML document to PDF with headless Chromium. The browser is always closed, even when
// rendering fails.
export async function htmlToPdf(input: HtmlToPdfInput): Promise<Uint8Array> {
  const browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: LAUNCH_ARGS });
  try {
    const page = await browser.newPage();
    await page.setContent(input.html, { waitUntil: "load" });
    const hasBands = Boolean(input.header || input.footer);
    const pdf = await page.pdf({
      format: input.pageSize === "LETTER" ? "Letter" : "A4",
      printBackground: true,
      displayHeaderFooter: hasBands,
      headerTemplate: input.header ? htmlBand(input.header) : "<span></span>",
      footerTemplate: input.footer ? htmlBand(input.footer) : "<span></span>",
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
