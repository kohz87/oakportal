import type { Page } from "puppeteer-core";
import { bandRoomMm } from "@/lib/templates/sheets/band-room-mm";
import { htmlBand } from "./html-band";

// How much of the page a letterhead band needs, in millimetres from the edge. page: an empty one, for measuring only.
export async function bandRoom(page: Page, band: Parameters<typeof htmlBand>, widthMm: number): Promise<number> {
  await page.setContent('<!doctype html><html><body style="margin:0"><div style="width:' + widthMm + 'mm">' + htmlBand(...band) + "</div></body></html>", { waitUntil: "load" });
  return bandRoomMm(await page.evaluate(() => document.body.firstElementChild?.getBoundingClientRect().height ?? 0));
}
