import "./load-test-env";
import { existsSync } from "node:fs";
import JSZip from "jszip";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { chromePath } from "@/lib/pdf/chrome-path";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { readGeneratedPdf } from "@/server/generation/read-generated-pdf";
import { renderDocumentDocx } from "@/server/generation/render-document-docx";
import { createTemplate } from "@/server/templates/create-template";
import { updateTemplate } from "@/server/templates/update-template";
import { openGenerateScreen, type GenerateScreen } from "../helpers/open-generate-screen";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeGenerateFixture } from "./helpers/make-generate-fixture";

const printed = vi.hoisted(() => [] as unknown[]);
vi.mock("@/lib/pdf/html-to-pdf", () => ({
  htmlToPdf: async (input: unknown) => {
    printed.push(input);
    return new TextEncoder().encode("%PDF-1.4 ZZ UX TEST");
  },
}));
vi.mock("@/lib/pdf/convert-docx-to-pdf", () => ({ convertDocxToPdf: async () => ({ kind: "unavailable" }) }));

// Generate documents in a real Chrome with the real server functions behind it: skipped when Chrome is not installed. No server and no network.
describe.skipIf(!existsSync(chromePath()))("Generate documents in Chrome", () => {
  let browser: Browser;
  let page: Page;
  let screen: GenerateScreen;
  let t: Awaited<ReturnType<typeof makeGenerateFixture>>;
  let ctx: Ctx;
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
    t = await makeGenerateFixture("generate-browser");
    workspaces.push(t.ws.id);
    ctx = t.full;
    await page?.close();
    page = await browser.newPage();
    page.on("dialog", (dialog) => void dialog.accept());
    page.on("pageerror", (error) => failures.push(String(error)));
    failures.length = 0;
    await page.setViewport({ width: 1440, height: 1000 });
    screen = await openGenerateScreen(page, () => ctx);
  }, 60_000);

  const wait = (ms = 60) => new Promise((done) => setTimeout(done, ms));
  // Nothing typed waits to be read, and nothing is being read.
  const quiet = async () => {
    let before = -1;
    while (before !== screen.asked.length) {
      before = screen.asked.length;
      await wait(800);
    }
  };
  const paper = async () => (await page.$eval(".tpl-paper", (el) => (el as HTMLElement).innerText)).replace(/\s+/g, " ");
  const said = async () => (await page.$eval("body", (el) => (el as HTMLElement).innerText)).replace(/\s+/g, " ");
  const button = async (name: string) => {
    await page.locator(`::-p-aria([name="${name}"][role="button"])`).click();
    await wait();
  };
  const doc = async (name: string) => {
    await page.evaluate((text) => ([...document.querySelectorAll<HTMLElement>(".doc-tabs [role=tab]")].find((one) => one.innerText.includes(text))!).click(), name);
    await wait(150);
  };
  const company = async (id: string) => {
    await page.select('select[aria-label="Company"]', id);
    await page.waitForSelector(".tpl-paper .ProseMirror");
    await quiet();
  };
  const box = (key: string) => `[data-live-key="${key}"] :is(input:not([type=hidden]),select,textarea)`;
  const fill = async (key: string, text: string) => {
    // In the middle of the window: the bar at the foot may cover a box at its edge.
    await page.$eval(box(key), (el) => el.scrollIntoView({ block: "center" }));
    await page.click(box(key), { count: 3 });
    await page.keyboard.press("Backspace");
    await page.keyboard.type(text);
    await page.keyboard.press("Tab");
    await wait();
  };
  const under = (key: string, name: string) => page.evaluate((at, text) => ([...document.querySelectorAll<HTMLElement>(`[data-live-key="${at}"] .live-link`)].find((one) => one.innerText === text)!).click(), key, name);
  // Types into the page itself, after these words.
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
    await wait();
  };
  const next = async () => {
    await button("Next: fill in and edit");
    await page.waitForSelector(".tpl-paper .ProseMirror");
    await quiet();
  };
  const start = async (templates: { id: string }[], companies: { id: string }[] = [t.companies[0]!]) => {
    await screen.open();
    for (const { id } of templates) await tick(id, "template");
    await button("Next: companies");
    for (const { id } of companies) await tick(id, "company");
    await next();
  };
  // Its button in the list, or the one that takes it out of "Selected".
  const tick = async (id: string, kind: "template" | "company") => {
    const name = kind === "template" ? (await db.documentTemplate.findUniqueOrThrow({ where: { id } })).name : (await db.company.findUniqueOrThrow({ where: { id } })).name;
    await page.evaluate((text) => ["Add ", "Added "].flatMap((word) => document.querySelector<HTMLElement>(`button[aria-label="${word + text}"]`) ?? [])[0]!.click(), name);
    await wait();
  };
  const create = async () => {
    await button("Generate");
    await page.waitForFunction(() => document.body.innerText.includes("Documents generated"), { timeout: 60_000 });
  };
  const made = () => db.generatedDocument.findMany({ where: { workspaceId: t.ws.id }, orderBy: { createdAt: "asc" } });
  const text = (one: { contentJson: unknown; liveState: unknown }) => renderLiveHtml({ doc: one.contentJson, state: one.liveState } as unknown as LiveDocument).replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
  // The number of a numbered section is a style on the page and text in the draft.
  const words = (value: string) => value.replace("048616. 1 Appointment", "048616. Appointment").replace(/\s+/g, "");

  // Regression: an answer was put in every document that asks the same, with "Also in …" and "Only here" under its box.
  it("an answer, a section, a person switched off and words written in one document reach no other document and no other company", async () => {
    await start([t.resolution, t.consent, t.letter], t.companies);
    expect(await paper()).toContain("The registered address of the Company is 1 ZZ Road Singapore 048616.");
    await page.locator("summary ::-p-text(Record details)").click();
    await wait();
    expect(await said()).toContain("From the company’s record");
    const others: [string, string][] = [];
    for (const name of ["Cover letter", "Consent to act"]) {
      await doc(name);
      others.push([name, await paper()]);
    }
    await doc("Directors’ resolution");
    await fill("meeting.date", "2027-01-15");
    await fill("effective.date", "2027-03-01");
    await page.locator(".live-sections ::-p-text(Open a bank account)").click();
    await page.locator(".live-people ::-p-text(ZZ Lim Wei)").click();
    await quiet();
    expect(await paper()).toMatch(/Dated 15 Jan 2027.*with effect from 1 Mar 2027.*an account be opened/);
    expect(await said()).not.toMatch(/Also in|Only here|Only in this document|Same as the others/);
    for (const [name, before] of others) {
      await doc(name);
      expect(await paper()).toBe(before);
    }
    await fill("meeting.date", "2027-02-20");
    await doc("Directors’ resolution");
    expect(await paper()).toContain("Dated 15 Jan 2027.");
    await company(t.companies[1]!.id);
    expect(await paper()).toMatch(/Harbour Kite/i);
    expect(await paper()).not.toMatch(/2027|an account be opened/);
    expect(await db.generatedDocument.count({ where: { workspaceId: t.ws.id } })).toBe(0);
    expect(failures).toEqual([]);
  }, 60_000);

  // Regression: only those with the post of the list could be switched on, so a list of secretaries with none could not be filled at all.
  it("anybody can be put on a list of people: somebody of the company with another post, and a contact with a role and an ID number typed for this document alone", async () => {
    const line = (words: string) => ({ type: "paragraph", content: [{ type: "text", text: words }] });
    const { value } = await createTemplate(t.maker, { name: "ZZ UX TEST Secretary notice", category: "LETTER", pageSize: "A4", contentJson: { type: "doc", content: [line("{{company.name}}"), { type: "oakSection", attrs: { ...newSectionAttrs("who", "Secretary", "required"), repeat: "officers", posts: ["secretary"] }, content: [line("{{officer.name}}, {{officer.role}} (ID {{officer.idNumber}}), signs.")] }] } });
    await db.contact.create({ data: { workspaceId: t.ws.id, fullName: "ZZ Outside Person", contactType: "INDIVIDUAL" } });
    const records = async () => JSON.stringify([await db.companyOfficer.findMany({ where: { workspaceId: t.ws.id }, orderBy: { id: "asc" } }), await db.contact.findMany({ where: { workspaceId: t.ws.id }, orderBy: { id: "asc" } })]);
    const before = await records();
    await start([value]);
    expect(await page.$eval(".doc-tabs, .live-strip", (el) => el.textContent)).not.toMatch(/No blanks|Complete/);
    await button("Add person");
    await page.locator("::-p-aria([name='Add to Secretary from the company’s record']) ::-p-text(ZZ Tan Siti)").click();
    await quiet();
    expect(await paper()).toContain("ZZ Tan Siti, Director");
    await button("Add person");
    await page.type(".add-person input[type=search]", "Outside");
    await page.locator("::-p-aria([name='Add to Secretary from the contacts']) ::-p-text(ZZ Outside Person)").click();
    await quiet();
    // The post of the list is offered as the role.
    expect(await page.$$eval(".person-details datalist", (all) => all.map((one) => (one as HTMLDataListElement).options[0]!.value))).toEqual(["Secretary", "Secretary"]);
    const outside = await page.evaluateHandle(() => [...document.querySelectorAll(".live-people .live-switch")].find((one) => one.textContent!.includes("ZZ Outside Person"))!);
    for (const [name, words] of [["role", "Joint secretary"], ["idNumber", "S7777777Z"]] as const) {
      await (await outside.$(`input[name$="${name}"]`))!.click();
      await page.keyboard.type(words);
    }
    await quiet();
    expect(await paper()).toContain("ZZ Outside Person, Joint secretary (ID S7777777Z), signs.");
    // Off and on again, whatever the post.
    await page.locator(".live-people ::-p-text(ZZ Tan Siti)").click();
    await quiet();
    expect(await paper()).not.toContain("ZZ Tan Siti");
    await page.locator(".live-people ::-p-text(ZZ Tan Siti)").click();
    await quiet();
    expect(await paper()).toContain("ZZ Tan Siti, Director");
    await create();
    expect((await made())[0]!.content.replace(/<[^>]+>/g, "")).toContain("ZZ Outside Person, Joint secretary (ID S7777777Z), signs.");
    expect(await records()).toBe(before);
    expect(failures).toEqual([]);
  }, 60_000);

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

  it("what somebody wrote stays through answers, sections, people, other documents and companies, step 1, a refresh, and Save & Exit with its draft opened again", async () => {
    await start([t.resolution, t.consent], t.companies);
    await write("who has agreed to act", " ZZ MY OWN WORDS");
    const has = async () => expect(await paper()).toContain("who has agreed to act ZZ MY OWN WORDS");
    await fill("effective.date", "2027-03-01");
    await has();
    await page.locator(".live-sections ::-p-text(Open a bank account)").click();
    await quiet();
    await has();
    expect(await paper()).toContain("That an account be opened with");
    await page.locator(".live-people ::-p-text(ZZ Lim Wei)").click();
    await quiet();
    await has();
    expect(await paper()).not.toContain("Signed by ZZ Lim Wei");
    await doc("Consent to act");
    await doc("Directors’ resolution");
    await has();
    await company(t.companies[1]!.id);
    expect(await paper()).toMatch(/Harbour Kite/i);
    expect(await paper()).not.toMatch(/ZZ MY OWN WORDS|1 Mar 2027/);
    await company(t.companies[0]!.id);
    await has();
    await button("Back");
    await next();
    await has();
    await wait(2500);
    // The address of the page is that of its draft, so a refresh reads it again.
    const [kept] = await db.generationWizardDraft.findMany({ where: { workspaceId: t.ws.id } });
    expect(await page.evaluate(() => location.search)).toBe("?draft=" + kept!.id);
    await screen.resume(kept!.id);
    await page.waitForSelector(".tpl-paper .ProseMirror");
    await quiet();
    await has();
    expect(await paper()).toMatch(/with effect from 1 Mar 2027.*an account be opened/);
    expect(await paper()).not.toContain("Signed by ZZ Lim Wei");
    await button("Save & Exit");
    await page.waitForFunction(() => (window as unknown as { went: string[] }).went.length > 0);
    const [draft] = await db.generationWizardDraft.findMany({ where: { workspaceId: t.ws.id } });
    await screen.resume(draft!.id);
    await page.waitForSelector(".tpl-paper .ProseMirror");
    await quiet();
    await has();
    expect(await paper()).not.toContain("Signed by ZZ Lim Wei");
    // Taking the document out asks first; Cancel keeps all.
    await button("Back");
    await button("Back");
    await tick(t.resolution.id, "template");
    expect(await said()).toContain("What you wrote or formatted yourself in these documents is lost: ZZ UX TEST Directors’ resolution for ZZ UX TEST Kopi Lane Pte. Ltd.");
    await button("Cancel");
    await button("Next: companies");
    await next();
    await has();
    expect(failures).toEqual([]);
  }, 90_000);

  it("Generate makes what is on the screen: the opened ones as edited, and those nobody opened from the records", async () => {
    await start([t.resolution, t.consent], t.companies);
    await page.select(box("new.name"), (await page.$$eval(box("new.name") + " option", (all) => (all as HTMLOptionElement[]).find((one) => one.textContent!.includes("ZZ Tan Siti"))!.value)));
    await wait(300);
    await fill("meeting.date", "2027-01-15");
    await fill("effective.date", "2027-02-01");
    await write("who has agreed to act", " ZZ MY OWN WORDS");
    await quiet();
    const resolution = await paper();
    await doc("Consent to act");
    await page.select(box("new.name"), (await page.$$eval(box("new.name") + " option", (all) => (all as HTMLOptionElement[]).find((one) => one.textContent!.includes("ZZ Tan Siti"))!.value)));
    await quiet();
    const consent = await paper();
    expect(consent).toContain("I, ZZ Tan Siti, of 5 ZZ Close, Singapore 258888, agree to act");
    expect(await said()).not.toContain("S1234567D");
    await create();
    const all = await made();
    const of = (templateId: string, at: number) => all.find((one) => one.templateId === templateId && one.companyId === t.companies[at]!.id)!;
    expect(words(text(of(t.resolution.id, 0)))).toBe(words(resolution));
    expect(words(text(of(t.consent.id, 0)))).toBe(words(consent));
    // Nobody opened the second company's. The dates typed for the first are not theirs.
    expect(text(of(t.resolution.id, 1))).toMatch(/HARBOUR KITE|Harbour Kite/);
    expect(text(of(t.resolution.id, 1))).not.toMatch(/15 Jan 2027|ZZ MY OWN WORDS/);
    const unopened = text(of(t.resolution.id, 1));
    expect(all.every((one) => one.status === "DRAFT")).toBe(true);
    expect(of(t.resolution.id, 0).content).toContain("S1234567D");
    // The same batch again: opened, the second company's page shows what was made of it unopened.
    await start([t.resolution, t.consent], t.companies);
    await company(t.companies[1]!.id);
    expect(words(await paper())).toBe(words(unopened));
    expect(failures).toEqual([]);
  }, 60_000);

  it("what is missing is named as the question is, and the colours of the page are in nothing that is made: not the draft, its PDF, its Word file nor the kept batch", async () => {
    await start([t.consent]);
    expect(await page.$$(".tpl-paper .oak-field-blank")).not.toEqual([]);
    expect(await page.$$(".tpl-paper .oak-field-filled")).not.toEqual([]);
    await fill("meeting.date", "2027-01-15");
    await quiet();
    await wait(2500);
    const kept = JSON.stringify(await db.generationWizardDraft.findMany({ where: { workspaceId: t.ws.id } }));
    expect(kept).toContain("2027-01-15");
    printed.length = 0;
    await create();
    expect(await said()).toMatch(/Missing: [^.]*New director/);
    expect(await said()).not.toMatch(/New name/);
    const draft = (await made())[0]!;
    await readGeneratedPdf(ctx, { documentId: draft.id });
    const word = await JSZip.loadAsync(await renderDocumentDocx(ctx, draft));
    const xml = await Promise.all(Object.values(word.files).filter((one) => one.name.endsWith(".xml")).map((one) => one.async("string")));
    expect(printed.length).toBeGreaterThan(0);
    expect(xml.join("")).toContain("agree to act as a director");
    for (const one of [kept, JSON.stringify(draft), JSON.stringify(printed), xml.join("")]) expect(one).not.toMatch(/oak-field-(blank|filled)|mark-(open|filled)|FED7AA|DCFCE7|C2410C/i);
    expect(failures).toEqual([]);
  }, 60_000);

  it("Next blank goes on to the next document, and the switch counts the blanks of each", async () => {
    await start([t.consent, t.letter]);
    expect(await page.$$eval(".doc-tabs [role=tab]", (all) => all.map((one) => one.getAttribute("aria-label")))).toEqual([expect.stringMatching(/Consent to act, \d to fill in$/), expect.stringMatching(/Cover letter, 2 to fill in$/)]);
    await fill("meeting.date", "2027-01-15");
    await fill("effective.date", "2027-01-15");
    for (let left = 0; left < 5 && (await page.$eval(".doc-tabs .on", (el) => el.textContent!)).includes("Consent"); left += 1) {
      await button("Next blank");
      await wait(300);
      await page.keyboard.press("Escape");
      await wait(100);
    }
    expect(await page.$eval(".doc-tabs .on", (el) => el.textContent!)).toContain("Cover letter");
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

  it("a record changed just before Generate does not slip in unseen: the page is read again, and the draft is what it then shows", async () => {
    await start([t.letter]);
    await write("Please sign the enclosed papers", " ZZ MINE");
    await db.company.update({ where: { id: t.companies[0]!.id }, data: { name: "ZZ UX TEST Renamed Pte. Ltd." } });
    await button("Generate");
    await page.waitForFunction(() => document.body.innerText.includes("Look at it again before you generate."), { timeout: 30_000 });
    expect([await made(), await paper()]).toEqual([[], expect.stringMatching(/ZZ UX TEST Renamed Pte. Ltd.*ZZ MINE/)]);
    await create();
    expect(text((await made())[0]!)).toMatch(/ZZ UX TEST Renamed Pte. Ltd.*Please sign the enclosed papers ZZ MINE/);
  }, 60_000);

  it("a Word template asks its questions beside a plain note, and is made as ever", async () => {
    await start([t.word]).catch(() => undefined);
    await quiet();
    expect(await said()).toContain("Its text is not shown here yet.");
    await fill("custom.zz_reason", "ZZ because");
    await quiet();
    await create();
    expect((await made())[0]!.docxFileId).toBeTruthy();
  }, 60_000);

  it.each([[3, "its answers are on the page"], [2, "it opens at the companies"], [1, "it opens at the documents"]])("a draft saved at step %i of the old four still opens: %s", async (step) => {
    const officer = await db.companyOfficer.findFirstOrThrow({ where: { companyId: t.companies[0]!.id, name: "ZZ Tan Siti" } });
    // As it was stored before 23 December 2026: four steps, nothing for one document alone.
    const state = {
      step, templateIds: [t.resolution.id, t.consent.id], companyIds: [t.companies[0]!.id], category: "All", query: "", companyQuery: "",
      masterValues: { "meeting.date": "2027-01-15" }, personAnswers: {}, companyAnswers: { [t.companies[0]!.id]: { "new.name": { person: "officer:" + officer.id, origin: "listed" }, "company.name": { text: "ZZ Changed Pte. Ltd." } } },
      sectionTicks: { batch: { [t.resolution.id]: { bank: true } }, companies: {} }, people: {}, pickedContacts: {},
    };
    const draft = await db.generationWizardDraft.create({ data: { workspaceId: t.ws.id, userId: ctx.userId!, title: "ZZ UX TEST Old draft", step, state } });
    await screen.resume(draft.id);
    if (step === 1) await button("Next: companies");
    if (step < 3) await next();
    await page.waitForSelector(".tpl-paper .ProseMirror");
    await quiet();
    expect(await paper()).toMatch(/ZZ Changed Pte. Ltd..*Dated 15 Jan 2027.*That ZZ Tan Siti.*an account be opened/);
    expect(failures).toEqual([]);
  }, 60_000);

  it("somebody who may not read contacts gets no detail of a picked person, and the draft keeps no ID number", async () => {
    ctx = t.plain;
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
