import "./load-test-env";
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { db } from "@/lib/db/client";
import { createTemplate } from "@/server/templates/create-template";
import { generateBrowserKit } from "./helpers/generate-browser-kit";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";

// What the walk through the demo of 28 December 2026 found at the last step, measured in the frame of the app.
describe.skipIf(!existsSync(chromePath()))("The first screen of filling in, in Chrome", () => {
  const kit = generateBrowserKit("generate-first-screen", true);
  const { now, start, quiet, wait, said, button, doc, company, fill, tick } = kit;
  const line = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
  const make = async (name: string, content: object[]) => (await createTemplate(now.t.maker, { name, category: "CONTRACT", pageSize: "A4", contentJson: { type: "doc", content } } as never)).value;
  const secretary = () => make("ZZ UX TEST Resolution to appoint a corporate secretary of the company", [line("{{company.name}}"), { type: "oakSection", attrs: { ...newSectionAttrs("who", "Corporate secretary to be appointed", "required"), repeat: "contacts" }, content: [line("{{contact.name}} is appointed.")] }]);
  const contract = () => make("ZZ UX TEST Services letter", [line("Agreed with {{company.name}}"), { type: "oakSection", attrs: newSectionAttrs("cos", "Companies", "required"), content: [{ type: "oakAgreement", attrs: { prints: { part: "companies", lines: null } } }] }]);
  const mayStart = async () => {
    const role = await makeRole(now.t.ws.id, [["generation", "READ"], ["generation", "CREATE"], ["generation", "UPDATE"], ["templates", "READ"], ["companies", "READ"], ["contacts", "READ"], ["billing", "READ"], ["billing", "CREATE"], ["vault", "CREATE"], ["vault", "READ"]] as never);
    const user = await makeUser({ name: "ZZ UX TEST Preparer with Money" });
    await makeMembership(user.id, now.t.ws.id, role.id);
    now.ctx = personCtx(user.id, now.t.ws.id, role.id);
  };
  const at = (name: string) => now.page.evaluate((query) => document.querySelector(query)!.getBoundingClientRect().toJSON() as DOMRect, name);
  const free = async () => (await at(".gen-nav")).top - Math.max(0, (await at(".tpl-paper")).top);
  const cells = () => now.page.$$eval(".ov-cell", (all) => all.length);

  it("two companies and four documents leave 250 px of the paper at 1440x900 and some at 200%, whatever the bar says", async () => {
    const [who, needs] = [await secretary(), await contract()];
    for (const [width, height, least] of [[1440, 900, 250], [1920, 1080, 250], [720, 450, 120]] as const) {
      await now.page.setViewport({ width, height });
      for (const list of [[who, now.t.letter, needs, now.t.consent], [now.t.letter, who, needs, now.t.consent]]) {
        await start(list, now.t.companies);
        expect(await free()).toBeGreaterThanOrEqual(least);
        expect(await now.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        // Regression: "and 3 more" fell on a line of its own under the link, and the bar took that line from the paper.
        const [link, more] = [await at(".gen-nav .gen-stop > .live-link"), await at(".gen-nav .gen-more")];
        if (height > 560) expect(more.left).toBeGreaterThanOrEqual(link.right);
        if (height > 560) expect(more.bottom).toBeLessThanOrEqual(link.bottom + 1);
        // One line has the counts and the choice of the company.
        expect(await now.page.$$eval(".overview-line select[aria-label=Company]", (all) => all.length)).toBe(1);
        expect(await now.page.$eval(".overview-line", (one) => (one as HTMLElement).innerText)).toContain("8 documents: ");
      }
    }
  }, 240_000);

  // Regression (GI, point 8): the heading, the steps and tabs of three lines left no line of the paper on the first screen at 200%.
  it("in a low window the heading and the steps are one line, the first lines of the paper are on the first screen, and scrolled it has more than half of the window", async () => {
    const long = await make("ZZ UX TEST Notice of annual general meeting of all members", Array.from({ length: 30 }, (_, n) => line("Line " + n + " for {{company.name}}")));
    await now.page.setViewport({ width: 720, height: 450 });
    for (const [list, companies] of [[[long, now.t.letter, await contract(), now.t.consent], now.t.companies], [[long], now.t.companies.slice(0, 1)]] as const) {
      await start([...list], [...companies]);
      const bar = (await at(".gen-nav")).top;
      const lines = await now.page.$$eval(".tpl-paper .ProseMirror p", (all) => all.map((one) => one.getBoundingClientRect().toJSON() as DOMRect));
      expect(lines.filter(({ top, bottom }) => top >= 0 && bottom <= bar).length).toBeGreaterThanOrEqual(3);
      const before = (await at(".live-view")).top;
      const tools = await now.page.$eval(".tpl-toolbar", (one) => one.getBoundingClientRect().height);
      await now.page.evaluate(() => document.querySelectorAll<HTMLElement>(".live-view [role=tab]")[1]!.click());
      await wait(200);
      // The page does not jump: the switch moves up by the tools of the paper alone, which the people have not.
      expect(Math.abs((await at(".live-view")).top - before)).toBeLessThanOrEqual(tools + 6);
      await now.page.evaluate(() => document.querySelectorAll<HTMLElement>(".live-view [role=tab]")[0]!.click());
      await wait(200);
      const [title, ...steps] = await now.page.$$eval(".gen-top :is(h1,.step)", (all) => all.map((one) => one.getBoundingClientRect().toJSON() as DOMRect));
      expect(steps).toHaveLength(3);
      for (const { top, bottom } of steps) expect(Math.abs((top + bottom - title!.top - title!.bottom) / 2)).toBeLessThan(4);
      // Each step is still a button with its name.
      expect(await now.page.$$eval(".gen-top .step", (all) => all.map((one) => one.textContent))).toEqual(["✓Documents", "✓Companies", "3Fill in and edit"]);
      await now.page.evaluate(() => document.querySelector(".tpl-paper")!.scrollIntoView({ block: "start" }));
      await wait(300);
      expect(await free()).toBeGreaterThan(225);
    }
    await now.page.click(".gen-top .step.done");
    await wait();
    expect(await now.page.$eval(".gen-top .step.on", (one) => one.textContent)).toBe("1Documents");
  }, 120_000);

  // Regression (GJ, S2): the jump to the document came after the reading, and took away what somebody had pressed or gone to meanwhile.
  it("in a low window the step opens at the document only while nobody uses the page", async () => {
    await now.page.setViewport({ width: 720, height: 450 });
    const focused = () => now.page.evaluate(() => { const { top, bottom } = document.activeElement!.getBoundingClientRect(); return { seen: top >= 0 && bottom <= innerHeight, y: scrollY }; });
    const slowly = async (meanwhile: () => Promise<void>) => {
      await now.screen.open();
      await tick(now.t.letter.id, "template");
      await button("Next: companies");
      for (const { id } of now.t.companies) await tick(id, "company");
      await now.page.evaluate(() => {
        const page = window as unknown as { askServer(...of: string[]): Promise<string> };
        const ask = page.askServer;
        page.askServer = async (...of) => { await new Promise((done) => setTimeout(done, 1500)); return ask(...of); };
      });
      await button("Next: fill in and edit");
      await now.page.waitForSelector(".fill-step");
      await meanwhile();
      await now.page.waitForSelector(".tpl-paper .ProseMirror", { timeout: 15_000 });
      await quiet();
    };
    await slowly(async () => {});
    expect((await focused()).y).toBeGreaterThan(50);
    await slowly(() => now.page.focus('select[aria-label="Company"]'));
    expect(await focused()).toEqual({ seen: true, y: 0 });
    await slowly(() => now.page.click(".overview button"));
    expect((await focused()).seen).toBe(true);
    await slowly(() => now.page.keyboard.press("Tab"));
    expect((await focused()).seen).toBe(true);
  }, 120_000);

  it("Start an agreement is above the bar, on arriving and by a press on its cell", async () => {
    await mayStart();
    const needs = await contract();
    for (const [width, height] of [[1440, 900], [720, 450], [390, 600]] as const) {
      await now.page.setViewport({ width, height });
      await now.screen.open();
      for (const id of [needs.id, now.t.letter.id]) await kit.tick(id, "template");
      await button("Next: companies");
      for (const { id } of now.t.companies) await kit.tick(id, "company");
      await button("Next: fill in and edit");
      const seen = async () => {
        await now.page.waitForSelector(".doc-panel .btn");
        await quiet();
        const [way, bar] = [await at(".doc-panel .btn"), await at(".gen-nav")];
        expect(way.top).toBeGreaterThanOrEqual(0);
        expect(way.bottom).toBeLessThanOrEqual(bar.top);
      };
      await seen();
      await now.page.evaluate(() => document.querySelector<HTMLElement>(".overview-fold[aria-expanded=false]")?.click());
      await wait();
      await now.page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.ov-cell[aria-label*="Services letter"]')].at(-1)!.click());
      await seen();
    }
  }, 240_000);

  it("the table that showed all companies by itself shows one once somebody goes to a document from it, and stays when it was opened by hand", async () => {
    await now.page.setViewport({ width: 1440, height: 1400 });
    await now.screen.open();
    await now.page.evaluate(() => localStorage.clear());
    const press = () => now.page.evaluate(() => document.querySelectorAll<HTMLElement>(".ov-cell")[1]!.click());
    await start([now.t.letter, now.t.consent], now.t.companies);
    expect(await cells()).toBe(4);
    expect(await free()).toBeGreaterThanOrEqual(250);
    await press();
    await quiet();
    expect(await cells()).toBe(2);
    await now.page.click(".overview-fold");
    await wait();
    await press();
    await quiet();
    expect(await cells()).toBe(4);
  }, 120_000);

  it("what is missing is said whole once on the screen, at its place or in the bar", async () => {
    const who = await secretary();
    await start([who, now.t.letter]);
    const count = async () => (await said()).match(/Choose who to list under/g)?.length;
    expect([await count(), await said()]).toEqual([1, expect.stringContaining("Still to settle here: Corporate secretary to be appointed")]);
    expect(await now.page.$eval(".live-strip", (one) => (one as HTMLElement).innerText)).toMatch(/^Not complete/);
    await doc("Cover letter");
    await quiet();
    expect([await count(), await said()]).toEqual([1, expect.not.stringContaining("Still to settle here")]);
  }, 120_000);

  it("documents that were seen or filled in are not called unopened after Save & Exit, nor after Generate; Next blank goes with the last blank", async () => {
    // Without anything to fill in.
    const plain = await Promise.all(["One", "Two", "Three"].map((name) => make("ZZ UX TEST Note " + name, [line("Dear {{company.name}},")])));
    await start([now.t.letter, ...plain], now.t.companies);
    await fill("meeting.date", "2027-01-15");
    await doc("Note One");
    await quiet();
    const [first, second] = now.t.companies;
    await company(second!.id);
    await company(first!.id);
    const strip = () => now.page.$eval(".live-strip", (one) => (one as HTMLElement).innerText);
    expect(await strip()).toMatch(/^Nothing missing/);
    expect(await strip()).not.toContain("Next blank");
    const counts = () => now.page.$eval(".overview-line .s", (one) => one.textContent!);
    const bar = () => now.page.$eval(".gen-nav .floatbar-hint", (one) => one.textContent!);
    // Of the six notes two were on the screen.
    expect(await counts()).toBe("8 documents: 2 to fill in, 4 not opened yet, 2 complete");
    expect(await bar()).toBe("Documents: 2 to fill in, 4 not opened yet");
    await button("Save & Exit");
    await quiet();
    const draft = await db.generationWizardDraft.findFirstOrThrow({ where: { workspaceId: now.t.ws.id } });
    await now.screen.leave();
    await now.screen.resume(draft.id);
    await now.page.waitForSelector(".tpl-paper .ProseMirror");
    await quiet();
    expect(await counts()).toBe("8 documents: 2 to fill in, 4 not opened yet, 2 complete");
    expect(await bar()).toBe("Documents: 2 to fill in, 4 not opened yet");
    await kit.create();
    expect((await said()).match(/Not opened yet\./g)).toHaveLength(5);
    expect(kit.failures).toEqual([]);
  }, 180_000);
});
