import "./load-test-env";
import { existsSync } from "node:fs";
import JSZip from "jszip";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { chromePath } from "@/lib/pdf/chrome-path";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { readGeneratedPdf } from "@/server/generation/read-generated-pdf";
import { renderDocumentDocx } from "@/server/generation/render-document-docx";
import { createTemplate } from "@/server/templates/create-template";
import { updateTemplate } from "@/server/templates/update-template";
import { generateBrowserKit } from "./helpers/generate-browser-kit";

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
  const kit = generateBrowserKit("generate-browser");
  const { now, failures, wait, quiet, paper, said, button, doc, company, box, fill, write, next, start, tick, create, made } = kit;
  let [page, screen, t] = [now.page, now.screen, now.t];
  beforeEach(() => void ([page, screen, t] = [now.page, now.screen, now.t]));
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
    await page.click(`.live-side input[role=switch][aria-label="Open a bank account"]`);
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
    expect(await page.$eval(".live-strip", (el) => el.textContent)).not.toMatch(/Nothing missing|Complete/);
    await button("Add person");
    await page.locator("::-p-aria([name='Add to Secretary from the company’s record']) ::-p-text(ZZ Tan Siti)").click();
    await quiet();
    expect(await paper()).toContain("ZZ Tan Siti, Director");
    // By keyboard alone: the search has the focus once it is open, and whoever was added after that.
    const focused = () => page.evaluate(() => (document.activeElement as HTMLInputElement | null)?.closest(".live-switch")?.textContent ?? (document.activeElement as HTMLInputElement | null)?.type ?? "");
    await page.focus(".add-person button");
    await page.keyboard.press("Enter");
    await wait();
    expect(await focused()).toBe("search");
    await page.keyboard.press("Escape");
    await wait();
    expect(await page.evaluate(() => document.activeElement?.textContent)).toContain("Add person");
    await page.keyboard.press("Enter");
    await wait();
    await page.keyboard.type("Outside");
    await page.locator("::-p-aria([name='Add to Secretary from the contacts']) ::-p-text(ZZ Outside Person)").click();
    await quiet();
    expect(await focused()).toContain("ZZ Outside Person");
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

  it("what somebody wrote stays through answers, sections, people, other documents and companies, step 1, a refresh, and Save & Exit with its draft opened again", async () => {
    await start([t.resolution, t.consent], t.companies);
    await write("who has agreed to act", " ZZ MY OWN WORDS");
    const has = async () => expect(await paper()).toContain("who has agreed to act ZZ MY OWN WORDS");
    await fill("effective.date", "2027-03-01");
    await has();
    await page.click(`.live-side input[role=switch][aria-label="Open a bank account"]`);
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
    expect(await page.evaluate(() => location.search.split("&at=")[0])).toBe("?draft=" + kept!.id);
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
    await readGeneratedPdf(now.ctx, { documentId: draft.id });
    const word = await JSZip.loadAsync(await renderDocumentDocx(now.ctx, draft));
    const xml = await Promise.all(Object.values(word.files).filter((one) => one.name.endsWith(".xml")).map((one) => one.async("string")));
    expect(printed.length).toBeGreaterThan(0);
    expect(xml.join("")).toContain("agree to act as a director");
    for (const one of [kept, JSON.stringify(draft), JSON.stringify(printed), xml.join("")]) expect(one).not.toMatch(/oak-field-(blank|filled)|mark-(open|filled)|FED7AA|DCFCE7|C2410C/i);
    expect(failures).toEqual([]);
  }, 60_000);

  // Regression: words typed before the template asked for a date stayed green on the page.
  it("words that do not fit what the template asks now stay, in orange with why, and nothing is made of them until they are put right", async () => {
    const content = (type: "text" | "date") => ({ type: "doc", attrs: { fields: [{ key: "zz_start", label: "Start", type }] }, content: [{ type: "oakSection", attrs: newSectionAttrs("a", "ZZ Term", "on"), content: [{ type: "paragraph", content: [{ type: "text", text: "From {{zz_start}} on." }] }] }] });
    const about = { name: "ZZ UX TEST Term", category: "RESOLUTION", pageSize: "A4" } as const;
    const { id } = (await createTemplate(t.maker, { ...about, contentJson: content("text") })).value;
    await start([{ id }]);
    await fill("zz_start", "ZZ after Easter");
    await wait(2500);
    await updateTemplate(t.maker, id, { ...about, contentJson: content("date") });
    await screen.resume((await db.generationWizardDraft.findFirstOrThrow({ where: { workspaceId: t.ws.id } })).id);
    await page.waitForSelector(".tpl-paper .ProseMirror");
    await quiet();
    await button("Read it again");
    await quiet();
    const mark = () => page.$eval(".tpl-paper .oak-field", (one) => [one.textContent, getComputedStyle(one).backgroundColor, one.getAttribute("title")]);
    expect(await mark()).toEqual(["ZZ after Easter", "rgb(254, 215, 170)", "Enter a date like 1 Dec 2026."]);
    expect(await page.$eval('[data-live-key="zz_start"] .field', (one) => one.className)).toContain("mark-open");
    expect(await said()).toContain("Enter a date like 1 Dec 2026.");
    await fill("zz_start", "2027-03-01");
    await quiet();
    expect(await mark()).toEqual(["1 Mar 2027", "rgb(220, 252, 231)", "Start"]);
    expect(failures).toEqual([]);
  }, 60_000);

  it("Next blank goes round in its document while it has one, then a button that names the next document leads there", async () => {
    await start([t.letter, t.consent]);
    expect(await page.$$eval(".ov-cell", (all) => all.map((one) => one.getAttribute("aria-label")))).toEqual([expect.stringMatching(/Cover letter for .*: 2 to fill in$/), expect.stringMatching(/Consent to act for .*: \d to fill in$/)]);
    const shown = () => page.$eval(".ov-cell.on", (el) => el.getAttribute("aria-label")!);
    for (let press = 0; press < 3; press += 1) {
      // The line above the text is under the toolbar while the page is scrolled.
      await page.evaluate(() => scrollTo(0, 0));
      await button("Next blank");
      await wait(300);
      await page.keyboard.press("Escape");
      await wait(100);
      expect(await shown()).toContain("Cover letter");
    }
    await fill("meeting.date", "2027-01-15");
    await fill("return.date", "2027-01-20");
    await quiet();
    await page.evaluate(() => scrollTo(0, 0));
    expect(await page.$eval(".live-strip", (el) => (el as HTMLElement).innerText)).toMatch(/^Nothing missing\s+Go to ZZ UX TEST Consent to act/);
    await button("Go to ZZ UX TEST Consent to act");
    await quiet();
    expect(await shown()).toContain("Consent to act");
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
});
