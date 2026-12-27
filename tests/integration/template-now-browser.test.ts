import "./load-test-env";
import { existsSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { chromePath } from "@/lib/pdf/chrome-path";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { updateTemplate } from "@/server/templates/update-template";
import { openGenerateScreen, type GenerateScreen } from "../helpers/open-generate-screen";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeResolutionFixture } from "./helpers/make-resolution-fixture";

vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => new TextEncoder().encode("%PDF-1.4 ZZ UX TEST") }));

// Off while the page is as it was before a link that can't print was refused: the batch could be started then.
const check = vi.hoisted(() => ({ isOn: true }));
vi.mock("@/server/generation/sections/find-missing-sections", async (original) => {
  const real = await original<typeof import("@/server/generation/sections/find-missing-sections")>();
  return { findMissingSections: (...args: Parameters<typeof real.findMissingSections>) => (check.isOn ? real.findMissingSections(...args) : Promise.resolve([])) };
});

const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const section = (id: string, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on") }, content });
const doc = (...content: TiptapNode[]): TiptapNode => ({ type: "doc", content });
const NOW = "Use the template as it is now";

// A batch whose template was put right in Setup after it was started, in a real Chrome with the real server functions behind it: skipped when Chrome is not installed.
describe.skipIf(!existsSync(chromePath()))("a batch that can't be made from the text it was started with, in Chrome", () => {
  let browser: Browser;
  let page: Page;
  let screen: GenerateScreen;
  let t: Awaited<ReturnType<typeof makeResolutionFixture>>;
  const workspaces: string[] = [];
  beforeAll(async () => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  }, 60_000);
  afterAll(async () => {
    await browser?.close();
    for (const id of workspaces) await deleteTestWorkspace(db, id);
  });
  beforeEach(async () => {
    t = await makeResolutionFixture("template-now");
    workspaces.push(t.workspaceId);
    await t.clause("zz-inner", "", "inner words");
    await publish(doc(section("a", line("ZZ words for {{company.name}}"), line("ZZ bank {{custom.bankName}}")), section("b", line("ZZ second part"))));
    await spoil();
    check.isOn = false;
    await page?.close();
    page = await browser.newPage();
    page.on("dialog", (dialog) => void dialog.accept());
    await page.setViewport({ width: 1440, height: 1000 });
    screen = await openGenerateScreen(page, () => t.ctx);
    await screen.open();
    await page.click(`.pick-step button[aria-label="Add ZZ UX TEST Letter"]`);
    await button("Next: companies");
    await page.click(`.pick-step button[aria-label="Add ${t.company.name}"]`);
    await wait();
    await button("Next: fill in and edit");
    await page.waitForSelector(".tpl-paper .ProseMirror");
    await quiet();
  }, 60_000);

  const version = async () => (await db.documentTemplate.findUniqueOrThrow({ where: { id: t.template.id } })).version;
  const publish = async (contentJson: TiptapNode) => updateTemplate(t.ctx, t.template.id, { name: "ZZ UX TEST Letter", category: "RESOLUTION", pageSize: "A4", contentJson }, await version(), { allSections: true });
  // The text the page has is one that was stored before a link that can't print was refused.
  const spoil = async () => {
    const contentJson = doc(section("a", line("ZZ words for {{company.name}}"), line("ZZ see {{> zz-inner}} here"), line("ZZ bank {{custom.bankName}}")), section("b", line("ZZ second part"))) as object;
    await db.documentTemplate.update({ where: { id: t.template.id }, data: { contentJson, resolutionPreset: Prisma.DbNull } });
    await db.documentTemplateVersion.updateMany({ where: { templateId: t.template.id, version: await version() }, data: { contentJson, resolutionPreset: Prisma.DbNull } });
  };
  const wait = (ms = 80) => new Promise((done) => setTimeout(done, ms));
  const quiet = async () => {
    let before = -1;
    while (before !== screen.asked.length || screen.waiting() > 0) {
      before = screen.asked.length;
      await wait(800);
    }
  };
  const button = async (name: string) => {
    await page.locator(`::-p-aria([name="${name}"][role="button"])`).click();
    await wait();
  };
  const says = () => page.$eval("#app", (el) => (el as HTMLElement).innerText.replace(/\s+/g, " "));
  const write = async (after: string, text: string) => {
    await page.evaluate((words) => {
      const walker = document.createTreeWalker(document.querySelector(".tpl-paper .ProseMirror")!, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const at = walker.currentNode.textContent!.indexOf(words);
        if (at < 0) continue;
        (document.querySelector(".tpl-paper .ProseMirror") as HTMLElement).focus();
        return getSelection()!.setPosition(walker.currentNode, at + words.length);
      }
      throw new Error("Not on the page: " + words);
    }, after);
    await wait();
    await page.keyboard.type(text);
    await quiet();
  };
  // Generate, by a server that did not refuse the text yet, which broke off before the draft was made.
  const startAndFail = async () => {
    screen.fail = (name) => name === "generate-batch-item-action";
    await button("Generate");
    await page.waitForFunction(() => document.body.innerText.includes("1 failed"));
    screen.fail = null;
    check.isOn = true;
  };
  const shot = async (name: string) => {
    for (const width of process.env.ZZ_SHOT ? [1440, 1920, 720] : []) for (const theme of ["light", "dark"]) {
      await page.setViewport({ width, height: 1000 });
      await page.evaluate((one) => document.documentElement.setAttribute("data-theme", one), theme);
      await wait(200);
      await page.screenshot({ path: process.env.ZZ_SHOT + "/" + name + "-" + width + "-" + theme + ".png" });
    }
    await page.evaluate(() => document.documentElement.setAttribute("data-theme", "light"));
    await page.setViewport({ width: 1440, height: 1000 });
  };
  const made = async () => (await db.generatedDocument.findFirstOrThrow({ where: { workspaceId: t.workspaceId, deletedAt: null } })).content;

  // Regression: the refusal said to put the template right, and refused again when that was done.
  it("offers the template as it is now in the line that says why, and keeps the answers and what was written", async () => {
    await write("ZZ second part", " ZZ MINE");
    await startAndFail();
    await button("Read again and make ZZ UX TEST Letter - " + (await title()));
    await quiet();
    expect(await says()).toContain("cannot be made");
    expect(await says()).not.toContain(NOW);
    await publish(doc(section("a", line("ZZ words for {{company.name}}"), line("{{> zz-inner}}"), line("ZZ bank {{custom.bankName}}")), section("b", line("ZZ second part"))));
    await button("Read again and make ZZ UX TEST Letter - " + (await title()));
    await quiet();
    expect(await says()).toContain("Its template was changed in Setup after this batch was started");
    await shot("now-line");
    await button(NOW + " for ZZ UX TEST Letter - " + (await title()));
    await page.waitForFunction(() => document.body.innerText.includes("1 generated"));
    const content = await made();
    for (const words of ["inner words", "ZZ second part ZZ MINE"]) expect(content.replace(/<[^>]*>/g, "")).toContain(words);
    expect(content).not.toContain("ZZ see");
  }, 60_000);

  it("asks first when what was written does not fit the new text", async () => {
    await write("ZZ second part", " ZZ MINE");
    await startAndFail();
    await publish(doc(section("a", line("ZZ words for {{company.name}}"), line("{{> zz-inner}}"))));
    await button("Read again and make ZZ UX TEST Letter - " + (await title()));
    await quiet();
    await button(NOW + " for ZZ UX TEST Letter - " + (await title()));
    await page.waitForSelector("dialog[open], [role=dialog]");
    expect(await page.$eval("dialog[open], [role=dialog]", (el) => (el as HTMLElement).innerText)).toContain("so it would be lost");
    await shot("now-ask");
    await button("Cancel");
    await quiet();
    expect(await made()).toBe("");
    await button(NOW + " for ZZ UX TEST Letter - " + (await title()));
    await page.waitForSelector("dialog[open], [role=dialog]");
    await button(NOW);
    await page.waitForFunction(() => document.body.innerText.includes("1 generated"));
    expect(await made()).toContain("inner words");
    expect(await made()).not.toContain("ZZ MINE");
  }, 60_000);

  // Regression: one word typed in the section with the bad link kept the whole old section, and the draft said "1 generated" with the bad place in it.
  it("asks first when a section that was written in holds the bad place, and names it", async () => {
    await write("ZZ words for", " ZZ MINE");
    await startAndFail();
    await publish(doc(section("a", line("ZZ words for {{company.name}}"), line("{{> zz-inner}}"), line("ZZ new words"), line("ZZ bank {{custom.bankName}}")), section("b", line("ZZ second part"))));
    await button("Read again and make ZZ UX TEST Letter - " + (await title()));
    await quiet();
    await button(NOW + " for ZZ UX TEST Letter - " + (await title()));
    await page.waitForSelector("dialog[open], [role=dialog]");
    expect(await page.$eval("dialog[open], [role=dialog]", (el) => (el as HTMLElement).innerText)).toContain("“ZZ a”");
    await shot("now-ask-section");
    expect(await made()).toBe("");
    await button(NOW);
    await page.waitForFunction(() => document.body.innerText.includes("1 generated"));
    const content = await made();
    for (const words of ["inner words", "ZZ new words"]) expect(content).toContain(words);
    expect(content).not.toMatch(/missing section|zz-inner|ZZ MINE/);
  }, 60_000);

  it("before Generate says it once, with the same way on", async () => {
    await publish(doc(section("a", line("ZZ words for {{company.name}}"), line("{{> zz-inner}}")), section("b", line("ZZ second part"))));
    check.isOn = true;
    await button("Generate");
    await quiet();
    const text = await says();
    expect(text).toContain("no document can be made from the text from before");
    expect(text).not.toMatch(/it is what will be made|stands among other words/);
    await shot("now-setup");
    await button(NOW);
    await quiet();
    expect(await says()).toContain("inner words");
  }, 60_000);

  const title = async () => (await db.generatedDocument.findFirstOrThrow({ where: { workspaceId: t.workspaceId } })).title.replace(/^ZZ UX TEST Letter - /, "");
});
