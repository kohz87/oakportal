import type { Page } from "puppeteer-core";
import { LOOK_PROPERTY } from "@/lib/templates/block-look/look-style";
import { runOnLines } from "./run-on-lines";
import { layOutTabs } from "@/lib/templates/tabs/lay-out-tabs";

// Makes the tabs of a printable page reach their stops, on lines of the width they print with. Nothing for a page without tabs.
export async function setTabs(page: Page, html: string, textWidthMm: number): Promise<void> {
  if (!html.includes(LOOK_PROPERTY + ":tab")) return;
  await runOnLines(page, layOutTabs.toString(), true, textWidthMm);
}
