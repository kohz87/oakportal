import "./load-test-env";
import { existsSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { chromePath } from "@/lib/pdf/chrome-path";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { createTemplate } from "@/server/templates/create-template";
import { openGenerateScreen, type GenerateScreen } from "../helpers/open-generate-screen";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeResolutionFixture } from "./helpers/make-resolution-fixture";

vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => new TextEncoder().encode("%PDF-1.4 ZZ UX TEST") }));

// The Sections card of Generate documents in a real Chrome, with the real server functions behind it: skipped when Chrome is not installed.
describe.skipIf(!existsSync(chromePath()))("the sections of a document, in Chrome", () => {
  let browser: Browser;
  let page: Page;
  let screen: GenerateScreen;
  let t: Awaited<ReturnType<typeof makeResolutionFixture>>;
  const workspaces: string[] = [];
  const failures: string[] = [];

  beforeAll(async () => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  }, 60_000);
  afterAll(async () => {
    await browser?.close();
    for (const id of workspaces) await deleteTestWorkspace(db, id);
  });
  beforeEach(async () => {
    t = await makeResolutionFixture("sections-browser");
    workspaces.push(t.workspaceId);
    await page?.close();
    page = await browser.newPage();
    page.on("dialog", (dialog) => void dialog.accept());
    page.on("pageerror", (error) => failures.push(String(error)));
    failures.length = 0;
    await page.setViewport({ width: 1440, height: 1000 });
    screen = await openGenerateScreen(page, () => t.ctx);
  }, 60_000);

  const start = async () => {
    await screen.open();
    await page.click(`.pick-step button[aria-label="Add ${t.template.name}"]`);
    await button("Next: companies");
    await page.click(`.pick-step button[aria-label="Add ${t.company.name}"]`);
    await wait();
    await button("Next: fill in and edit");
    await page.waitForSelector(".tpl-paper .ProseMirror");
    await quiet();
  };

  const wait = (ms = 80) => new Promise((done) => setTimeout(done, ms));
  const quiet = async () => {
    let before = -1;
    while (before !== screen.asked.length) {
      before = screen.asked.length;
      await wait(800);
    }
  };
  const button = async (name: string) => {
    await page.locator(`::-p-aria([name="${name}"][role="button"])`).click();
    await wait();
  };
  const paper = async () => (await page.$eval(".tpl-paper", (el) => (el as HTMLElement).innerText)).replace(/\s+/g, " ").trim();
  const card = () => page.$$eval(".live-side .secs-pick b", (all) => all.map((one) => (one as HTMLElement).innerText));
  const menu = async (heading: string, action: string) => {
    await button("More for " + heading);
    await page.evaluate((text) => [...document.querySelectorAll<HTMLElement>(".pop button")].find((one) => one.innerText === text)!.click(), action);
    await quiet();
  };
  const write = async (after: string, text: string) => {
    await page.evaluate((words) => {
      const walker = document.createTreeWalker(document.querySelector(".tpl-paper .ProseMirror")!, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const at = walker.currentNode.textContent!.indexOf(words);
        if (at < 0) continue;
        (document.querySelector(".tpl-paper .ProseMirror") as HTMLElement).focus();
        getSelection()!.setPosition(walker.currentNode, at + words.length);
        return;
      }
      throw new Error("Not on the page: " + words);
    }, after);
    await wait();
    await page.keyboard.type(text);
    await quiet();
  };
  const undo = async () => {
    // The message's own, not the text editor's.
    await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("button")].filter((one) => one.innerText === "Undo" && !one.closest(".tpl-toolbar")).at(-1)!.click());
    await quiet();
  };
  const flip = async (name: string) => {
    await page.click(`.live-side input[role=switch][aria-label="${name}"]`);
    await quiet();
  };
  const addFromLibrary = async (...labels: string[]) => {
    await button("Add section");
    await page.waitForSelector(".secs-picks");
    for (const label of labels) await page.evaluate((text) => [...document.querySelectorAll<HTMLElement>(".secs-picks label")].find((one) => one.querySelector("b")!.innerText === text)!.click(), label);
    await wait();
    await page.click("[role=dialog] button[type=submit]");
    await quiet();
  };
  const [BANK, OFFICE] = ["OPENING OF BANK ACCOUNT", "CHANGE OF OFFICE"];
  const [OPEN, SUBJECT, DATED] = ["ZZ open", "ZZ Subject of the day", "ZZ dated"];

  it("stand in one list in paper order, change from it, keep the words written in them, and are made as shown", async () => {
    await start();
    expect(await card()).toEqual([OPEN, SUBJECT, "1. " + BANK, "2. " + OFFICE, DATED]);
    expect(await paper()).toContain("RESOLVED that an account be opened with");
    const said = await page.$eval("body", (el) => (el as HTMLElement).innerText);
    expect(said).not.toMatch(/Resolution items|Required|standard clause|Also in|Only here|nothing was made/i);
    expect(await page.$$eval(".live-side h2", (all) => all.map((one) => (one as HTMLElement).innerText).filter((one) => /Resolutions|Sections/.test(one)))).toEqual(["Sections"]);

    await write("RESOLVED that the office", " of the Company, as agreed,");
    await menu(OFFICE, "Move up");
    expect(await card()).toEqual([OPEN, SUBJECT, "1. " + OFFICE, "2. " + BANK, DATED]);
    const moved = await paper();
    expect(moved).toContain("office of the Company, as agreed, move to");
    expect(moved.indexOf("the office")).toBeLessThan(moved.indexOf("an account be opened"));
    // By the arrow keys on its handle, and back.
    await page.focus(`.secs-grip[aria-label^="Move ${OFFICE}"]`);
    await page.keyboard.press("ArrowDown");
    await quiet();
    expect((await card()).slice(2, 4)).toEqual(["1. " + BANK, "2. " + OFFICE]);
    await page.keyboard.press("ArrowUp");
    await quiet();
    expect((await card()).slice(2, 4)).toEqual(["1. " + OFFICE, "2. " + BANK]);

    // Off, it leaves the paper and its name stays; chosen, it is shown where it would stand; on again it has its words.
    await flip(OFFICE);
    expect((await card()).slice(2, 4)).toEqual([OFFICE, "1. " + BANK]);
    expect(await paper()).not.toContain("the office");
    await page.evaluate((name) => [...document.querySelectorAll<HTMLElement>(".secs-pick")].find((one) => one.innerText.startsWith(name))!.click(), OFFICE);
    await wait(200);
    expect(await paper()).toContain("office of the Company, as agreed,");
    expect(await page.$$eval(".secs-item.on", (all) => all.length)).toBe(1);
    await flip(OFFICE);
    expect(await paper()).toContain("office of the Company, as agreed, move to");
    await flip(BANK);
    expect(await card()).toEqual([OPEN, SUBJECT, "1. " + OFFICE, BANK, DATED]);

    await button("Generate");
    await page.waitForFunction(() => document.body.innerText.includes("Documents generated"), { timeout: 60_000 });
    const [made] = await db.generatedDocument.findMany({ where: { workspaceId: t.workspaceId } });
    const text = renderLiveHtml({ doc: made!.contentJson, state: made!.liveState } as unknown as LiveDocument).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    expect(text).toContain("as agreed, move to");
    expect(text).not.toContain("an account be opened");
    expect(failures).toEqual([]);
  }, 120_000);

  it("show the answer to a section's question that the draft holds, once it is resumed", async () => {
    await start();
    const box = '[data-live-key="custom.bankName"] :is(input:not([type=hidden]),textarea)';
    await page.type(box, "ZZ Straits Bank");
    await page.keyboard.press("Tab");
    await quiet();
    expect(await paper()).toContain("be opened with ZZ Straits Bank on");
    await button("Save & Exit");
    await page.waitForFunction(() => (window as unknown as { went: string[] }).went.length > 0);
    const [draft] = await db.generationWizardDraft.findMany({ where: { workspaceId: t.workspaceId } });
    await page.evaluate(() => sessionStorage.clear());
    await screen.resume(draft!.id);
    await page.waitForSelector(".tpl-paper .ProseMirror");
    await quiet();
    expect(await paper()).toContain("be opened with ZZ Straits Bank on");
    expect(await page.$eval(box, (el) => (el as HTMLInputElement).value)).toBe("ZZ Straits Bank");
    expect(failures).toEqual([]);
  }, 120_000);

  it("are added from the library, several at once, and in own words, can be removed, and survive a reload", async () => {
    await db.templatePartial.create({ data: { workspaceId: t.workspaceId, name: "zz-empty", displayName: "ZZ Empty", category: "OTHER", content: "", placeholders: [], createdById: t.userId, contentJson: { type: "doc", content: [{ type: "paragraph" }] } } });
    await start();
    await button("Add section");
    await page.waitForSelector(".secs-picks");
    // One without words is not offered, and the dialog says so.
    expect(await page.$$eval(".secs-picks b", (all) => all.map((one) => (one as HTMLElement).innerText))).toEqual(["ZZ zz-bank", "ZZ zz-office"]);
    expect(await page.$eval(".secs-left", (el) => (el as HTMLElement).innerText)).toContain("ZZ Empty");
    await page.keyboard.press("Escape");
    await wait();
    await addFromLibrary("ZZ zz-office", "ZZ zz-bank");
    expect(await card()).toEqual([OPEN, SUBJECT, "1. " + BANK, "2. " + OFFICE, "3. ZZ zz-office", "4. ZZ zz-bank", DATED]);

    await button("Add section");
    await page.waitForSelector("[role=dialog]");
    await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("[role=dialog] button, [role=dialog] [role=tab], [role=dialog] label")].find((one) => one.innerText === "Write your own")!.click());
    await page.waitForSelector("[role=dialog] textarea");
    expect(await page.$eval("[role=dialog]", (el) => (el as HTMLElement).innerText)).not.toMatch(/Always on|start/i);
    await page.type("[role=dialog] input[name=name]", "ZZ Thanks");
    await page.type("[role=dialog] textarea", "that everybody be thanked.");
    await page.click("[role=dialog] button[type=submit]");
    await quiet();
    expect((await card()).at(-2)).toBe("5. ZZ Thanks");
    expect(await paper()).toMatch(/ZZ THANKS .*everybody be thanked\./i);
    await write("everybody be thanked", " warmly");

    await menu("ZZ Thanks", "Remove");
    expect((await card()).at(-2)).toBe("4. ZZ zz-bank");
    expect(await paper()).not.toContain("thanked");
    await undo();
    expect((await card()).at(-2)).toBe("5. ZZ Thanks");
    expect(await paper()).toContain("thanked warmly");
    // One of the template can only be switched off.
    await button("More for " + SUBJECT);
    expect(await page.$$eval(".pop button", (all) => all.map((one) => (one as HTMLElement).innerText))).not.toContain("Remove");
    await page.keyboard.press("Escape");

    const before = await card();
    await button("Save & Exit");
    await page.waitForFunction(() => (window as unknown as { went: string[] }).went.length > 0);
    const [draft] = await db.generationWizardDraft.findMany({ where: { workspaceId: t.workspaceId } });
    await page.evaluate(() => sessionStorage.clear());
    await screen.resume(draft!.id);
    await page.waitForSelector(".tpl-paper .ProseMirror");
    await quiet();
    expect(await card()).toEqual(before);
    expect(await paper()).toContain("thanked warmly");
    expect(failures).toEqual([]);
  }, 120_000);

  it("take the blank resolution's place, and leave it once somebody wrote in it", async () => {
    await db.documentTemplate.update({ where: { id: t.template.id }, data: { resolutionPreset: { subject: "", sections: [] } } });
    await start();
    const blank = await card();
    // The first field still blank on the paper, filled in through its own small box.
    const fillNext = async (words: string) => {
      await page.click(".tpl-paper .oak-field-blank");
      await page.waitForSelector(".live-pop :is(input,textarea)");
      await page.type(".live-pop :is(input,textarea)", words);
      await page.click(".live-pop button[type=submit]");
      await quiet();
    };
    await addFromLibrary("ZZ zz-office");
    expect((await card()).at(-2)).toBe("1. ZZ zz-office");
    expect(await card()).toHaveLength(blank.length);
    await undo();
    expect(await card()).toEqual(blank);
    await fillNext("ZZ TYPED HEADING");
    await fillNext("RESOLVED as typed in the text.");
    await addFromLibrary("ZZ zz-office");
    expect((await card()).at(-2)).toBe("2. ZZ zz-office");
    expect(await paper()).toMatch(/ZZ TYPED HEADING RESOLVED as typed in the text\./);
    expect(failures).toEqual([]);
  }, 120_000);

  // Saves the draft, lets something happen to it meanwhile, and opens it again.
  const comeBack = async (meanwhile: (draft: { id: string; state: unknown }) => Promise<unknown>) => {
    await button("Save & Exit");
    await page.waitForFunction(() => (window as unknown as { went: string[] }).went.length > 0);
    const [draft] = await db.generationWizardDraft.findMany({ where: { workspaceId: t.workspaceId } });
    await meanwhile(draft!);
    await page.evaluate(() => sessionStorage.clear());
    await screen.resume(draft!.id);
    await page.waitForSelector(".tpl-paper .ProseMirror");
    await quiet();
  };
  const said = () => page.$eval("body", (el) => (el as HTMLElement).innerText);

  const bin = (name: string, deletedAt: Date | null) => db.templatePartial.updateMany({ where: { workspaceId: t.workspaceId, name }, data: { deletedAt } });

  it("say so when the library's section is gone, and give its words up only when asked twice", async () => {
    await t.clause("zz-thanks", "VOTE OF THANKS", "RESOLVED that {{custom.whom}} be thanked.");
    await start();
    await addFromLibrary("ZZ zz-thanks");
    await write("be thanked", " in ZZ my own words");
    await comeBack(() => bin("zz-thanks", new Date()));
    expect(await said()).toMatch(/What this document said in it is kept, and comes back with it\./);
    await button("Leave it out");
    expect(await page.$eval("[role=dialog],[role=alertdialog]", (el) => (el as HTMLElement).innerText)).toMatch(/with anything you wrote there, is lost/);
    await button("Cancel");
    await button("Keep my words");
    await quiet();
    expect(await paper()).toContain("in ZZ my own words");
    expect(await said()).not.toMatch(/What this document said in it is kept/);
    expect(failures).toEqual([]);
  }, 120_000);

  it("keep what was typed in a given resolution while its section is in the recycle bin", async () => {
    await start();
    await write("RESOLVED that the office", " of ZZ my own words");
    await comeBack(() => bin("zz-office", new Date()));
    expect(await paper()).toContain("of ZZ my own words");
    expect(await said()).toMatch(/“ZZ zz-office” is in the recycle bin/);
    await comeBack(() => bin("zz-office", null));
    expect(await paper()).toContain("of ZZ my own words");
    expect(await said()).not.toMatch(/recycle bin|could not be joined/);
    expect(failures).toEqual([]);
  }, 120_000);

  it("take in the resolutions a template has no place for, with no Undo that would lose them", async () => {
    const { value } = await createTemplate(t.ctx, { name: "ZZ UX TEST Letter", category: "RESOLUTION", pageSize: "A4", contentJson: { type: "doc", content: [{ type: "oakSection", attrs: { ...newSectionAttrs("open", "ZZ letter", "required") }, content: [{ type: "paragraph", content: [{ type: "text", text: "To the members" }] }] }] } });
    t = { ...t, template: await db.documentTemplate.findUniqueOrThrow({ where: { id: value.id } }) };
    await start();
    const resolutions = { subject: "", items: [{ id: "given", kind: "CUSTOM", heading: "ZZ GIVEN", body: "RESOLVED as ZZ given before." }] };
    await comeBack(({ id, state }) => db.generationWizardDraft.update({ where: { id }, data: { state: { ...(state as object), own: { [t.company.id]: { [t.template.id]: { resolutions } } } } as Prisma.InputJsonObject } }));
    await button("Put them in");
    await quiet();
    expect(await paper()).toMatch(/ZZ GIVEN.*RESOLVED as ZZ given before\./);
    expect(await said()).toContain("They are in the list of sections. Remove takes one out.");
    expect(await page.$$eval("button", (all) => all.filter((one) => one.innerText === "Undo" && !one.closest(".tpl-toolbar")).length)).toBe(0);
    // Nor by the keyboard.
    await page.focus(".tpl-paper .ProseMirror");
    await page.keyboard.down("Control");
    await page.keyboard.press("z");
    await page.keyboard.up("Control");
    await quiet();
    expect(await paper()).toContain("RESOLVED as ZZ given before.");
    expect(failures).toEqual([]);
  }, 120_000);
});
