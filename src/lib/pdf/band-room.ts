import type { Page } from "puppeteer-core";
import { htmlBand } from "./html-band";

// Chrome puts a running band this far from the edge of the paper; the gap is left between it and the text.
const EDGE_MM = 4;
const GAP_MM = 2;
const MM_PER_PX = 25.4 / 96;

// How much of the page a letterhead band needs, in millimetres from the edge. page: an empty one, for measuring only.
export async function bandRoom(page: Page, band: Parameters<typeof htmlBand>, widthMm: number): Promise<number> {
  await page.setContent('<!doctype html><html><body style="margin:0"><div style="width:' + widthMm + 'mm">' + htmlBand(...band) + "</div></body></html>", { waitUntil: "load" });
  const height = await page.evaluate(() => document.body.firstElementChild?.getBoundingClientRect().height ?? 0);
  return Math.round((EDGE_MM + height * MM_PER_PX + GAP_MM) * 100) / 100;
}
