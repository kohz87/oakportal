import { readdir, rm } from "node:fs/promises";
import { join } from "node:path";
import type { ElementHandle } from "puppeteer-core";
import { readDownload } from "./read-download";
import { DIALOG, FORM } from "./selectors";
import type { SentrowebTab } from "./session-types";
import { waitFor } from "./wait-for";

// Sentroweb's own report of the result on the page: EXPORT, then the link in the box. Null when any of it fails, also when the check is told to stop: the result is read by then, and a match is never thrown away.
export async function exportReport(tab: SentrowebTab, signal?: AbortSignal): Promise<Uint8Array | null> {
  const { page, downloadDir, timeouts } = tab;
  try {
    for (const name of await readdir(downloadDir)) await rm(join(downloadDir, name), { force: true });
    const button = await page.evaluateHandle((form) => [...document.querySelectorAll(form.button)].find((one) => (one.textContent ?? "").replace(/\s+/g, " ").trim().toUpperCase() === form.exportText) ?? null, FORM);
    await (button.asElement() as ElementHandle<Element>).click();
    await waitFor(() => page.evaluate((dialog) => (document.querySelector(dialog.root)?.textContent ?? "").includes(dialog.reportText), DIALOG), { ms: timeouts.stepMs, signal, otherwise: "EVIDENCE_MISSING" });
    await page.click(DIALOG.reportLink);
    return await readDownload(tab, signal);
  } catch {
    return null;
  }
}
