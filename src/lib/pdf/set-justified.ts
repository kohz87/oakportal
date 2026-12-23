import type { Page } from "puppeteer-core";
import { layOutJustified } from "@/lib/templates/letter/lay-out-justified";
import { pageFontOf } from "@/lib/templates/page-font-of";
import { runOnLines } from "./run-on-lines";

// Lays the justified lines of a printable page out as Word does. Nothing for a page that was not made from a Word file with such lines.
export async function setJustified(page: Page, html: string, textWidthMm: number): Promise<void> {
  const font = pageFontOf(html);
  if (typeof font !== "string" && font.justify) await runOnLines(page, layOutJustified.toString(), font.justify === "word2013", textWidthMm);
}
