import { existsSync } from "node:fs";
import puppeteer, { type Browser } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { openTemplateScreen } from "./helpers/open-template-screen";

// The Insert menu and Publish of a template's page in a real Chrome: skipped when Chrome is not installed. No server and no network.
const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const DOC: TiptapNode = {
  type: "doc",
  content: [
    { type: "oakSection", attrs: newSectionAttrs("a", "ZZ Terms", "on"), content: [line("ZZ for {{Company Name}}.")] },
    { type: "oakSection", attrs: { ...newSectionAttrs("b", "ZZ Appointment", "on"), numbered: true }, content: [{ type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "ZZ Appointment" }] }] },
    { type: "oakSection", attrs: { ...newSectionAttrs("c", "ZZ Appointment", "on"), partOf: "b", repeat: "directors" }, content: [line("ZZ that {{director.name}} is appointed.")] },
  ],
};

describe.skipIf(!existsSync(chromePath()))("a template's page in Chrome", () => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  }, 60_000);
  afterAll(() => browser?.close());

  // Regression: a numbered resolution that prints for each director was there twice, by its heading and by the part under it.
  it("offers each section once to refer to, and says after Publish which field nobody knows, without stopping it", async () => {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    const { open } = await openTemplateScreen(page);
    await open({ contentJson: DOC, turned: true });
    const status = () => page.$eval(".tpl-status", (one) => one.textContent);
    expect(await status()).toBe("Not published yet. Publishing makes version 4.");
    // The menu asks for a place in the wording first.
    await page.click(".tpl-paper .ProseMirror p");
    await page.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>(".tpl-toolbar button")].find((one) => one.textContent!.trim() === "More")?.click());
    await page.waitForFunction(() => [...document.querySelectorAll(".tpl-pop-anchor > button")].some((one) => one.textContent!.trim() === "Insert"));
    await page.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>(".tpl-pop-anchor > button")].find((one) => one.textContent!.trim() === "Insert")!.click());
    await page.waitForSelector(".tpl-pop-list");
    expect(await page.$$eval(".tpl-pop-list > *", (all) => all.map((one) => one.textContent).slice(all.findIndex((one) => one.textContent === "Reference to") + 1))).toEqual(["ZZ Terms", "ZZ Appointment"]);
    await page.keyboard.press("Escape");
    await page.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>(".tpl-lib-save button")].find((one) => one.textContent === "Publish")!.click());
    await page.waitForFunction(() => document.querySelector(".tpl-status")?.textContent?.includes("Version 4 is published."));
    expect(await status()).toBe("Version 4 is published. “{{Company Name}}” is not a known field: it has to be written into each document.");
    if (process.env.ZZ_SHOT) await page.screenshot({ path: process.env.ZZ_SHOT + "/publish.png" });
    await page.close();
  }, 60_000);
});
