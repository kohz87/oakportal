import "./load-test-env";
import { existsSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { chromePath } from "@/lib/pdf/chrome-path";
import { updateTemplate } from "@/server/templates/update-template";
import { generateBrowserKit } from "./helpers/generate-browser-kit";

vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => new TextEncoder().encode("%PDF-1.4 ZZ UX TEST") }));

// The draft a batch is kept in, in a real Chrome with the real server functions behind it: skipped when Chrome is not installed.
describe.skipIf(!existsSync(chromePath()))("the draft of Generate documents in Chrome", () => {
  const kit = generateBrowserKit("generate-drafts");
  const { now, failures, openPage, wait, quiet, paper, said, button, box, fill, write, next, start, create, made } = kit;
  let [page, screen, t] = [now.page, now.screen, now.t];
  beforeEach(() => void ([page, screen, t] = [now.page, now.screen, now.t]));
  const text = (one: { contentJson: unknown; liveState: unknown }) => renderLiveHtml({ doc: one.contentJson, state: one.liveState } as unknown as LiveDocument).replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
  const drafts = () => db.generationWizardDraft.findMany({ where: { workspaceId: t.ws.id } });
  // Opens a draft as its address does.
  const resume = async (id: string, on = screen, to = page) => {
    await on.resume(id);
    await to.waitForSelector(".tpl-paper .ProseMirror");
    await wait(1200);
  };

  // Regressions: a window that fell behind said only "Not saved"; its Generate took away the newer draft, and both windows made the documents.
  it("two windows on one draft: the one behind says so, makes nothing, and goes on with the newer one or with a draft of its own", async () => {
    await start([t.letter]);
    await wait(2500);
    const id = (await drafts())[0]!.id;
    const other = await openPage();
    await resume(id, other.screen, other.page);
    await page.bringToFront();
    await fill("meeting.date", "2027-01-15");
    await wait(2500);
    const theirs = async () => (await other.page.$eval("body", (el) => (el as HTMLElement).innerText)).replace(/\s+/g, " ");
    await other.page.bringToFront();
    await other.page.click(box("return.date"), { count: 3 });
    await other.page.keyboard.type("2027-02-02");
    await other.page.keyboard.press("Tab");
    await wait(2500);
    expect(await theirs()).toContain("This draft was changed in another window.");
    expect(await theirs()).toContain("Choose above which draft goes on.");
    expect(await other.page.$eval("button[aria-label=Generate]", (el) => (el as HTMLButtonElement).disabled)).toBe(true);
    expect(await drafts()).toHaveLength(1);
    // On a phone the notice keeps its words and its buttons inside itself.
    const wide = other.page.viewport()!;
    await other.page.setViewport({ width: 390, height: 844 });
    const notice = await other.page.$eval(".billing-banner", (el) => ({ inside: [...el.querySelectorAll("button")].every((one) => one.getBoundingClientRect().right <= el.getBoundingClientRect().right), words: el.querySelector(".a")!.getBoundingClientRect().width }));
    expect(notice.inside).toBe(true);
    expect(notice.words).toBeGreaterThan(200);
    await other.page.setViewport(wide);
    await other.page.locator("::-p-aria([name='Keep mine as a new draft'][role='button'])").click();
    await wait(2500);
    expect(await drafts()).toHaveLength(2);
    expect(await theirs()).not.toContain("changed in another window");
    expect(await other.page.evaluate(() => location.search)).not.toBe("?draft=" + id);
    await page.bringToFront();
    // The first window goes on, and each makes its own, once.
    await create();
    expect(await made()).toHaveLength(1);
    expect((await drafts()).map((one) => one.id)).not.toContain(id);
    await other.page.close();
    expect(failures).toEqual([]);
  }, 90_000);

  it("a window whose documents were made in another one gets those, and with other answers is led to them", async () => {
    await start([t.letter]);
    await wait(2500);
    const other = await openPage();
    await resume((await drafts())[0]!.id, other.screen, other.page);
    const third = await openPage();
    await resume((await drafts())[0]!.id, third.screen, third.page);
    await page.bringToFront();
    await create();
    // The same answers are the same start.
    await other.page.bringToFront();
    await other.page.locator("::-p-aria([name='Generate'][role='button'])").click();
    await other.page.waitForFunction(() => document.body.innerText.includes("Documents generated"), { timeout: 30_000 });
    expect(await made()).toHaveLength(1);
    await third.page.bringToFront();
    await third.page.click(box("return.date"), { count: 3 });
    await third.page.keyboard.type("2027-02-02");
    await third.page.keyboard.press("Tab");
    await wait(2500);
    expect(await third.page.$eval("[role=alert]", (el) => el.textContent)).toContain("The documents of this draft were made in another window.");
    expect(await third.page.$eval("[role=alert] a", (el) => el.getAttribute("href"))).toContain((await made())[0]!.id);
    expect([await made(), await drafts()].map((all) => all.length)).toEqual([1, 0]);
    await other.page.close();
    await third.page.close();
    expect(failures).toEqual([]);
  }, 90_000);

  // Regression: what was typed while the connection was lost stayed "Not saved" until the next key, and was gone after a reload.
  it("words typed while the server cannot be reached are saved when it can, and are there after a reload", async () => {
    await start([t.letter]);
    await wait(2500);
    const { id } = (await drafts())[0]!;
    const stored = async () => JSON.stringify((await drafts())[0]!.state);
    screen.cut = true;
    await write("Please sign the enclosed papers", " ZZ OFFLINE");
    await wait(2500);
    expect(await said()).toContain("Not saved. Trying again by itself.");
    expect(await stored()).not.toContain("ZZ OFFLINE");
    screen.cut = false;
    await page.evaluate(() => window.dispatchEvent(new Event("online")));
    await wait(1500);
    expect(await stored()).toContain("ZZ OFFLINE");
    expect(await said()).toContain("Draft saved");
    expect(await page.evaluate(() => sessionStorage.length)).toBe(0);

    screen.cut = true;
    await write("ZZ OFFLINE", " AND MORE");
    await wait(2500);
    screen.cut = false;
    // As a reload does it: the page is read again, and its draft has not the last words.
    await resume(id);
    expect(await paper()).toContain("ZZ OFFLINE AND MORE");
    await wait(2500);
    expect(await stored()).toContain("ZZ OFFLINE AND MORE");
    expect(failures).toEqual([]);
  }, 90_000);

  // Regression: the page opened with the choices of the last batch, kept in the browser tab.
  it("opens empty at the first step whatever was left before; what was left is one draft, which opens where it was", async () => {
    await start([t.resolution, t.consent]);
    await fill("meeting.date", "2027-01-15");
    await wait(2500);
    await screen.open();
    expect(await page.$$('button[aria-label^="Added "]')).toEqual([]);
    expect(await page.$(".tpl-paper")).toBeNull();
    expect(await page.evaluate(() => sessionStorage.length)).toBe(0);
    const drafts = () => db.generationWizardDraft.findMany({ where: { workspaceId: t.ws.id } });
    expect(await drafts()).toHaveLength(1);
    await screen.resume((await drafts())[0]!.id);
    await page.waitForSelector(".tpl-paper .ProseMirror");
    await quiet();
    expect(await paper()).toContain("Dated 15 Jan 2027.");
    await fill("effective.date", "2027-03-01");
    await wait(2500);
    expect(await drafts()).toHaveLength(1);
    expect(failures).toEqual([]);
  }, 60_000);

  it("a template changed meanwhile is said, and read again only when asked", async () => {
    await start([t.consent]);
    await write("agree to act as a director", " ZZ MINE");
    await updateTemplate(t.maker, t.consent.id, { name: "ZZ UX TEST Consent to act", category: "RESOLUTION", pageSize: "A4", contentJson: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "ZZ quite another text on {{meeting.date}}." }] }] } });
    await fill("effective.date", "2027-01-15");
    await quiet();
    expect(await said()).toContain("was changed in Setup after this batch was started.");
    expect(await paper()).toContain("ZZ MINE");
    await button("Read it again");
    expect(await said()).toContain("What you wrote or formatted yourself in these documents is lost:");
    await button("Read again");
    await page.waitForFunction(() => document.querySelector(".tpl-paper")?.textContent?.includes("ZZ quite another text"));
    await quiet();
    expect(await said()).not.toContain("was changed in Setup");
    await fill("meeting.date", "2027-01-15");
    await create();
    expect(text((await made())[0]!)).toBe("ZZ quite another text on 15 Jan 2027.");
    expect(failures).toEqual([]);
  }, 60_000);

  it.each([[3, "its answers are on the page"], [2, "it opens at the companies"], [1, "it opens at the documents"]])("a draft saved at step %i of the old four still opens: %s", async (step) => {
    const officer = await db.companyOfficer.findFirstOrThrow({ where: { companyId: t.companies[0]!.id, name: "ZZ Tan Siti" } });
    // As it was stored before 23 December 2026: four steps, nothing for one document alone.
    const state = {
      step, templateIds: [t.resolution.id, t.consent.id], companyIds: [t.companies[0]!.id], category: "All", query: "", companyQuery: "",
      masterValues: { "meeting.date": "2027-01-15" }, personAnswers: {}, companyAnswers: { [t.companies[0]!.id]: { "new.name": { person: "officer:" + officer.id, origin: "listed" }, "company.name": { text: "ZZ Changed Pte. Ltd." } } },
      sectionTicks: { batch: { [t.resolution.id]: { bank: true } }, companies: {} }, people: {}, pickedContacts: {},
    };
    const draft = await db.generationWizardDraft.create({ data: { workspaceId: t.ws.id, userId: now.ctx.userId!, title: "ZZ UX TEST Old draft", step, state } });
    await screen.resume(draft.id);
    if (step === 1) await button("Next: companies");
    if (step < 3) await next();
    await page.waitForSelector(".tpl-paper .ProseMirror");
    await quiet();
    expect(await paper()).toMatch(/ZZ Changed Pte. Ltd..*Dated 15 Jan 2027.*That ZZ Tan Siti.*an account be opened/);
    expect(failures).toEqual([]);
  }, 60_000);

  it("somebody who may not read contacts gets no detail of a picked person, and the draft keeps no ID number", async () => {
    now.ctx = t.plain;
    await start([t.resolution]);
    await page.select(box("new.name"), (await page.$$eval(box("new.name") + " option", (all) => (all as HTMLOptionElement[]).find((one) => one.textContent!.includes("ZZ Tan Siti"))!.value)));
    await quiet();
    expect(await paper()).toContain("ZZ Tan Siti (ID [contact detail you can't see])");
    expect(await page.content()).not.toMatch(/S1234567D|5 ZZ Close/);
    await wait(2500);
    expect(JSON.stringify(await db.generationWizardDraft.findMany({ where: { workspaceId: t.ws.id } }))).not.toMatch(/S1234567D|567D|5 ZZ Close/);
  }, 60_000);

  it.each([390, 768, 1024, 1440, 1920])("at %i wide nothing scrolls sideways or by itself, and every box and button has a name", async (width) => {
    await page.setViewport({ width, height: 900 });
    await start([t.resolution, t.consent, t.letter], t.companies);
    const wide = () => page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth));
    expect(await wide()).toBe(0);
    // Regression: the questions had a scroll of their own beside the page, and on a phone the page had one over the questions.
    const inner = await page.evaluate(() => {
      for (const one of document.querySelectorAll("details")) one.open = true;
      return [...document.querySelectorAll<HTMLElement>("main .fill-step, main .fill-step *")].filter((one) => !one.closest(".doc-tabs") && one.offsetParent !== null && /auto|scroll/.test(getComputedStyle(one).overflowY) && one.scrollHeight > one.clientHeight + 1).map((one) => one.className);
    });
    expect(inner).toEqual([]);
    const nameless = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("main :is(input:not([type=hidden]),select,textarea,button,[role=tab])")].filter((one) => one.offsetParent !== null).filter((one) => !(one.getAttribute("aria-label") || one.getAttribute("aria-labelledby") || one.innerText?.trim() || (one as HTMLInputElement).labels?.length || one.title)).map((one) => one.outerHTML.slice(0, 200)));
    expect(nameless).toEqual([]);
    // Every box is in sight once one is in it: not under the page on top, nor under the bar at the foot.
    const covered = await page.evaluate(async () => {
      const out: string[] = [];
      for (const one of document.querySelectorAll("details")) one.open = true;
      for (const one of document.querySelectorAll<HTMLElement>(".live-side :is(input:not([type=hidden]),select,textarea)")) {
        if (one.offsetParent === null || (one as HTMLInputElement).disabled) continue;
        one.focus();
        await new Promise((done) => setTimeout(done, 500));
        const { left, top, width: wide, height } = one.getBoundingClientRect();
        const on = document.elementFromPoint(left + wide / 2, top + height / 2);
        if (!on || !(one.contains(on) || on.closest("label")?.contains(one))) out.push(one.outerHTML.slice(0, 120) + " under " + on?.outerHTML.slice(0, 120));
      }
      return out;
    });
    expect(covered).toEqual([]);
    for (const step of ["companies", "documents"]) {
      await button("Back");
      expect([step, await wide()]).toEqual([step, 0]);
    }
  }, 60_000);
});
