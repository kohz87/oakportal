import "./load-test-env";
import { existsSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { chromePath } from "@/lib/pdf/chrome-path";
import { saveLiveDocument } from "@/server/generation/live/save-live-document";
import { openGenerateScreen, type GenerateScreen } from "../helpers/open-generate-screen";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeSigningBatchFixture } from "./helpers/make-signing-batch-fixture";
import { signingScreenDriver } from "./helpers/signing-screen-driver";

// From the documents to their envelopes, in a real Chrome with the real server functions behind it: skipped when Chrome is not installed. No server and no network.
describe.skipIf(!existsSync(chromePath()))("Generate, then Create envelope in Chrome", () => {
  let browser: Browser;
  let page: Page;
  let screen: GenerateScreen;
  let t: Awaited<ReturnType<typeof makeSigningBatchFixture>>;
  let ctx: Ctx;
  const workspaces: string[] = [];
  const failures: string[] = [];

  beforeAll(async () => {
    process.env.MAIL_MODE = "outbox";
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  }, 60_000);
  afterAll(async () => {
    await browser?.close();
    for (const id of workspaces) await deleteTestWorkspace(db, id);
  });
  beforeEach(async () => {
    t = await makeSigningBatchFixture("batch-envelope-browser");
    workspaces.push(t.ws.id);
    ctx = t.sender;
    await page?.close();
    page = await browser.newPage();
    page.on("dialog", (dialog) => void dialog.accept());
    page.on("pageerror", (error) => failures.push(String(error)));
    failures.length = 0;
    await page.setViewport({ width: 1440, height: 1000 });
    screen = await openGenerateScreen(page, () => ctx);
  }, 60_000);

  const { quiet, said, has, button, buttons, went, start, envelopes } = signingScreenDriver(() => ({ page, screen, ctx }));
  const drafts = () => db.generatedDocument.findMany({ where: { workspaceId: t.ws.id, deletedAt: null }, orderBy: { createdAt: "asc" } });
  const gone = () => page.waitForFunction(() => (window as unknown as { went: string[] }).went.length > 0, { timeout: 30_000 }).catch(async () => { throw new Error("It says: " + (await said())); });
  const CREATE = "Create envelope in e-signing";
  const KOPI = "ZZ UX TEST Kopi Lane Pte. Ltd.";
  const HARBOUR = "ZZ UX TEST Harbour Kite Pte. Ltd.";

  it("one company: Generate, then one press leads to its envelope in e-signing, once", async () => {
    await start([t.papers, t.letter], [t.companies[0]!]);
    await button("Generate");
    await has("Documents generated");
    expect(await envelopes()).toEqual([]);
    expect(await said()).toContain("2 documents. Creating the envelope finalises the documents; nothing is sent.");
    // Twice, as fast as the page takes it.
    await page.evaluate((name) => {
      const make = [...document.querySelectorAll("button")].find((one) => one.textContent === name)!;
      make.click();
      make.click();
    }, CREATE);
    await gone();
    const [envelope, ...none] = await envelopes();
    expect([none, envelope!.status, envelope!.documents.length, envelope!.recipients.length]).toEqual([[], "DRAFT", 2, 3]);
    expect(await went()).toEqual(["/documents/esigning/new?envelope=" + envelope!.id + "&check=1"]);
    expect(await db.esigningEmailDelivery.count({ where: { workspaceId: t.ws.id } })).toBe(0);
    expect(screen.asked.filter((name) => name === "make-batch-envelope-action")).toHaveLength(1);
    // A refresh starts empty.
    await screen.open();
    await quiet();
    expect(await said()).toContain("Add at least one document to continue.");
    expect(failures).toEqual([]);
  }, 180_000);

  it("several companies: one envelope each, listed with its link", async () => {
    await start([t.papers], t.companies);
    await button("Generate");
    await has("Documents generated");
    await button("Create 2 envelopes in e-signing");
    await has("Envelope ready in e-signing");
    await quiet();
    const all = await envelopes();
    expect(all.map(({ companyId, status }) => [companyId, status])).toEqual(t.companies.map(({ id }) => [id, "DRAFT"]));
    const links = await page.$$eval(".sent-row a", (list) => list.map((a) => a.getAttribute("href")));
    expect(links).toEqual(all.map(({ id }) => "/documents/esigning/new?envelope=" + id + "&check=1"));
    expect(await went()).toEqual([]);
    expect((await buttons()).filter((name) => name.startsWith("Create"))).toEqual([]);
    expect(failures).toEqual([]);
  }, 180_000);

  it("a blank and a document nobody opened are said before Generate and after it, and a blank one goes in no envelope until it is filled in", async () => {
    await start([t.papers, t.letterAsking], [t.companies[0]!]);
    await has("2 orange fields still to fill in, 1 document not opened yet.");
    await button("Generate");
    await has("Documents generated");
    expect(await said()).toContain("Not opened yet.");
    expect(await page.$$eval("a", (all) => all.map((one) => one.getAttribute("aria-label")).filter((name) => name?.startsWith("Fill in ")))).toHaveLength(1);
    await button(CREATE);
    await has("still has 2 blanks. Fill it in first.");
    expect(await envelopes()).toEqual([]);
    const doc = (await drafts()).find(({ templateId }) => templateId === t.letterAsking.id)!;
    expect(await page.$$eval("a", (all) => all.map((one) => one.getAttribute("href")))).toContain("/documents/generate?document=" + doc.id);
    const state = doc.liveState as unknown as LiveDocument["state"];
    const fields = Object.fromEntries(Object.entries(state.fields).map(([key, field]) => [key, field.value ? field : { ...field, value: "2027-01-15", source: "person", sourceNote: null }]));
    await saveLiveDocument(t.full, { documentId: doc.id, revision: doc.revision, contentJson: doc.contentJson, liveState: { ...state, fields } });
    await db.generatedDocument.update({ where: { id: doc.id }, data: { title: "ZZ UX TEST Renamed letter" } });
    // Filled in and renamed by a colleague, and never on this screen: that is said first.
    await button("Try again: " + KOPI);
    await has("was changed after it was made (the text and its name). No envelope was made yet.");
    await button("Use it as it is now: " + KOPI);
    await gone();
    expect((await envelopes())[0]!.documents).toHaveLength(2);
  }, 180_000);

  it("a second tab with the same batch leads to the same envelope", async () => {
    await start([t.papers], [t.companies[0]!]);
    const kept = (await db.generationWizardDraft.findMany({ where: { workspaceId: t.ws.id } }))[0]!;
    await button("Generate");
    await has("Documents generated");
    await button(CREATE);
    await gone();
    // The copy was opened before the first one was made.
    await screen.open({ canSend: true, resume: { id: kept.id, savedAt: kept.updatedAt.toISOString(), state: kept.state as never } });
    await page.waitForSelector(".tpl-paper .ProseMirror");
    await quiet();
    await button("Generate");
    await has("Documents generated");
    await button(CREATE);
    await gone();
    const [envelope, ...none] = await envelopes();
    expect([none, await went()]).toEqual([[], ["/documents/esigning/new?envelope=" + envelope!.id + "&check=1"]]);
    expect(await drafts()).toHaveLength(1);
  }, 180_000);

  it("one company that fails does not hold the other up, says why, and can be tried again", async () => {
    await start([t.papers], t.companies);
    await button("Generate");
    await has("Documents generated");
    screen.fail = (name, input) => name === "make-batch-envelope-action" && (input as { companyId: string }).companyId === t.companies[0]!.id;
    await button("Create 2 envelopes in e-signing");
    await has("ZZ refused by the test.");
    await has("Envelope ready in e-signing");
    expect((await envelopes()).map(({ companyId }) => companyId)).toEqual([t.companies[1]!.id]);
    screen.fail = null;
    await button("Try again: " + KOPI);
    await quiet();
    expect(await envelopes()).toHaveLength(2);
    expect(await buttons()).not.toContain("Try again: " + HARBOUR);
    expect(failures).toEqual([]);
  }, 180_000);

  it("somebody who may not make envelopes gets the drafts and no word of signing", async () => {
    await start([t.papers], [t.companies[0]!], { canSend: false });
    expect(await said()).not.toMatch(/signing/i);
    await button("Generate");
    await has("Documents generated");
    expect(await said()).not.toMatch(/signing|envelope/i);
    expect([await envelopes(), (await drafts()).length]).toEqual([[], 1]);
    expect(screen.asked).not.toContain("read-setup-seal-action");
  }, 180_000);

  it("on a phone names are readable in full, and what the press does is in sight above its button", async () => {
    await page.setViewport({ width: 390, height: 844 });
    const long = "ZZ UX TEST Directors’ resolution in writing to approve the accounts and the change of the registered office";
    await db.documentTemplate.update({ where: { id: t.papers.id }, data: { name: long } });
    await screen.open({ canSend: true });
    await page.waitForSelector(".pick-line");
    const cut = await page.$$eval(".pick-line .clip", (all) => all.filter((one) => one.scrollWidth > one.clientWidth + 1 || one.clientWidth < 120).map((one) => one.textContent));
    expect(cut).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await start([t.papers, t.letter], [t.companies[0]!]);
    await button("Generate");
    await has("Documents generated");
    await quiet();
    const [line, press, height] = await page.evaluate((name) => {
      const said = [...document.querySelectorAll(".card-h .s")].find((one) => one.textContent!.includes("finalises the documents"))!;
      const make = [...document.querySelectorAll("button")].find((one) => one.textContent === name)!;
      make.scrollIntoView({ block: "end" });
      return [said.getBoundingClientRect(), make.getBoundingClientRect(), window.innerHeight].map((one) => (typeof one === "number" ? one : { top: one.top, bottom: one.bottom, right: one.right })) as [DOMRect, DOMRect, number];
    }, CREATE);
    expect([line.top >= 0, line.bottom <= press.top, line.right <= 390, press.bottom <= height + 1]).toEqual([true, true, true, true]);
    // Not cut to a line that ends in dots.
    expect(await page.$$eval(".card-h .s", (all) => all.every((one) => one.scrollHeight <= one.clientHeight + 1 || getComputedStyle(one).display === "inline"))).toBe(true);
  }, 180_000);

  it("the keyboard is at the heading of the new step after Next", async () => {
    await screen.open({ canSend: true });
    await page.locator("::-p-aria([name=\"Add ZZ UX TEST Resolution to sign\"][role=\"button\"])").click();
    await button("Next: companies");
    expect(await page.evaluate(() => document.activeElement?.tagName + " " + document.activeElement?.textContent)).toMatch(/^H2 Companies/);
  }, 180_000);

  it("picks by the keyboard, and stays beside what is left when one is taken out", async () => {
    const [a, b] = ["ZZ UX TEST Resolution to sign", "ZZ UX TEST Minutes to sign"];
    const at = () => page.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.textContent);
    await screen.open({ canSend: true });
    for (const name of [a, b]) {
      await page.focus(`button[aria-label="Add ${name}"]`);
      await page.keyboard.press("Enter");
      await page.waitForSelector(`button[aria-label="Added ${name}"]`);
      expect(await at()).toBe("Added " + name);
    }
    await page.focus(`button[aria-label="Remove ${a}"]`);
    await page.keyboard.press("Enter");
    await page.waitForSelector(`button[aria-label="Add ${a}"]`);
    expect(await at()).toBe("Remove " + b);
    await page.keyboard.press("Enter");
    await page.waitForSelector(`button[aria-label="Add ${b}"]`);
    expect(await at()).toBe("Selected");
  }, 180_000);
});
