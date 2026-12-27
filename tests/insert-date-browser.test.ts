import { existsSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { formatDayKey } from "@/lib/time/format-day-key";
import { makeLiveExample } from "./helpers/make-live-example";
import { showScreenCode } from "./helpers/show-screen-code";

// The page of a section of the library, with what its text says kept on the window.
const CODE = `
  import "@/styles/index.css";
  import { createRoot } from "react-dom/client";
  import { ToastProvider } from "@/components/ui";
  import { LibraryEditor } from "@/components/editor/LibraryEditor";
  const start = JSON.stringify({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Dated this " }] }] });
  createRoot(document.getElementById("app")).render(<ToastProvider><LibraryEditor initial={start} onChange={(json) => { window.json = JSON.stringify(json); }} sections={[]} canEdit numbered={location.search === "?numbered"} numberStop heading="" side={() => null} /></ToastProvider>);
`;

describe.skipIf(!existsSync(chromePath()))("a date to ask for, put in a section from Insert field, in Chrome", () => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  }, 60_000);
  afterAll(() => browser?.close());

  const items = (page: Page) => page.$$eval("[role=menu] [role=menuitem]", (all) => all.map((one) => one.textContent!));
  const pick = (page: Page, words: string) => page.$$eval("[role=menu] [role=menuitem]", (all, text) => (all.find((one) => one.textContent === text) as HTMLElement).click(), words);
  const LOOKS = ["23 December 2026", "23 Dec 2026", "23rd December 2026", "23 day of December, 2026"];

  it.each([["?numbered", 1440], ["", 390]])("is picked, then how it prints, and the text asks for it and prints it so (%s, %i px)", async (kind, width) => {
    const page = await browser.newPage();
    await page.setViewport({ width, height: 900 });
    const open = await showScreenCode(page, { code: CODE, action: () => "", address: "/section" + kind });
    for (const look of LOOKS) {
      await open();
      await page.locator(".tpl-page-text p").click();
      await page.keyboard.press("End");
      await page.locator("::-p-text(Insert field)").click();
      // A field of its own first, then the dates: the menu is longer than the window.
      expect((await items(page)).slice(0, 4)).toEqual(["New field", "Resolution date", "Meeting date", "Letter date"]);
      await pick(page, "Resolution date");
      expect(await items(page)).toEqual(LOOKS);
      await pick(page, look);
      expect(await page.$("[role=menu]")).toBeNull();
      // The keyboard is back in the text, after the date.
      await page.waitForFunction(() => document.activeElement?.closest(".ProseMirror") != null);
      await page.keyboard.type(" ZZ.");
      const doc = JSON.parse(await page.evaluate(() => (window as unknown as { json: string }).json)) as TiptapNode;
      expect(renderLiveHtml(makeLiveExample(doc, { resolution: { date: formatDayKey("2026-12-23") } })).replaceAll(/<[^>]*>/g, "").replaceAll(/&nbsp;|\u00a0/g, " ").trim()).toBe("Dated this " + look + " ZZ.");
    }
    await page.close();
  }, 60_000);
});
