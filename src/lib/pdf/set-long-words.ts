import type { Page } from "puppeteer-core";
import { breakLongWords } from "./break-long-words";
import { runOnLines } from "./run-on-lines";

// Keeps one long word or value from making the whole document print smaller.
export async function setLongWords(page: Page, textWidthMm: number): Promise<void> {
  await runOnLines(page, breakLongWords.toString(), true, textWidthMm);
}
