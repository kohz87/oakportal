import "./load-test-env";
import { existsSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { chromePath } from "@/lib/pdf/chrome-path";
import { openGenerateScreen, type GenerateScreen } from "../helpers/open-generate-screen";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeSigningBatchFixture } from "./helpers/make-signing-batch-fixture";

// Send for signing in a real Chrome with the real server functions behind it: skipped when Chrome is not installed. No server and no network.
describe.skipIf(!existsSync(chromePath()))("Send for signing in Chrome", () => {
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
    t = await makeSigningBatchFixture("send-signing-browser");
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

  const wait = (ms = 60) => new Promise((done) => setTimeout(done, ms));
  const quiet = async () => {
    let before = -1;
    while (before !== screen.asked.length) {
      before = screen.asked.length;
      await wait(800);
    }
  };
  const said = async () => (await page.$eval("body", (el) => (el as HTMLElement).innerText)).replace(/\s+/g, " ");
  const has = (text: string) => page.waitForFunction((words) => document.body.innerText.replace(/\s+/g, " ").includes(words), { timeout: 30_000 }, text).catch(async () => {
    throw new Error("Not on the page: " + text + ". It says: " + (await said()));
  });
  const button = async (name: string) => {
    await page.locator(`::-p-aria([name="${name}"][role="button"])`).click();
    await wait();
  };
  const email = (name: string) => `input[aria-label="Email of ${name}"]`;
  const type = async (name: string, text: string) => {
    await page.click(email(name), { count: 3 });
    await page.keyboard.press("Backspace");
    await page.keyboard.type(text);
    await wait();
  };
  // Choices as step 1 leaves them, kept by a saved draft, so that each test starts where it matters.
  const start = async (templates: { id: string }[], companies: { id: string }[], canSend = true) => {
    const state = { step: 1, steps: 2 as const, templateIds: templates.map(({ id }) => id), companyIds: companies.map(({ id }) => id), category: "All", query: "", masterValues: {}, personAnswers: {}, companyAnswers: {}, sectionTicks: { batch: {}, companies: {} }, people: {}, own: {}, wording: {}, versions: {}, pickedContacts: {} };
    const draft = await db.generationWizardDraft.create({ data: { workspaceId: t.ws.id, userId: ctx.userId!, title: "ZZ UX TEST", state } as never });
    await screen.open({ canSend, resume: { id: draft.id, state } });
    await button("Next: fill in and edit");
    await page.waitForSelector(".tpl-paper .ProseMirror");
    await quiet();
  };
  const envelopes = () => db.esigningEnvelope.findMany({ where: { workspaceId: t.ws.id }, include: { recipients: true, documents: true } });

  it("a blank leads back to its place; filled in, each company's envelope goes to its people, once", async () => {
    await start([t.papers, t.letter, t.letterAsking], t.companies);
    await button("Next: signing");
    await has("Fill in the orange fields first. Then it can be sent.");
    expect(await page.$eval(".doc-switch .on", (el) => el.textContent!)).toContain("Cover letter");
    expect(screen.asked).not.toContain("read-setup-signers-action");
    for (const key of ["meeting.date", "return.date"]) {
      const box = `[data-live-key="${key}"] :is(input:not([type=hidden]),select,textarea)`;
      await page.$eval(box, (el) => el.scrollIntoView({ block: "center" }));
      await page.click(box, { count: 3 });
      await page.keyboard.type("2027-01-15");
      await page.keyboard.press("Tab");
      await quiet();
    }
    await button("Next: signing");
    await has("2 envelopes go to 3 people by email.");
    expect(await said()).toMatch(/ZZ Tan Siti Director · signs ZZ UX TEST Resolution to sign/);
    expect(await page.$$eval(".sign-step .t-grey", (all) => all.length)).toBe(2);

    // The same address twice, and none, hold Send back.
    await type("ZZ Lim Wei", "ZZ.tan.siti@example.com");
    expect(await said()).toContain("already uses this email. Each signer needs their own.");
    expect(await page.$eval('button[aria-label="Send 2 envelopes"]', (el) => (el as HTMLButtonElement).disabled)).toBe(true);
    await type("ZZ Lim Wei", "zz.new.address@example.com");
    // Nothing typed about people is kept in the tab or in the draft.
    await wait(400);
    expect(await page.evaluate(() => JSON.stringify(sessionStorage))).not.toContain("zz.new.address");
    // Twice, as fast as the page takes it.
    await page.evaluate(() => {
      const send = document.querySelector<HTMLButtonElement>('button[aria-label="Send 2 envelopes"]')!;
      send.click();
      send.click();
    });
    await has("Sent for signing");
    const all = await envelopes();
    expect(all.map(({ status, documents }) => [status, documents.length])).toEqual([["SENT", 3], ["SENT", 3]]);
    expect(all.flatMap(({ recipients }) => recipients.map((one) => one.email))).toContain("zz.new.address@example.com");
    expect(screen.asked.filter((name) => name === "start-generation-batch-action")).toHaveLength(1);
    // A refresh starts empty.
    await screen.open();
    await quiet();
    expect(await said()).toContain("Add at least one template to continue.");
    expect(await envelopes()).toHaveLength(2);
    expect(failures).toEqual([]);
  }, 180_000);

  it("a second tab with the same batch is told it was made already", async () => {
    await start([t.papers], [t.companies[0]!]);
    await button("Next: signing");
    await has("1 envelope goes to 3 people by email.");
    await quiet();
    const kept = (await db.generationWizardDraft.findMany({ where: { workspaceId: t.ws.id } }))[0]!;
    await button("Send 1 envelope");
    await has("Sent for signing");
    // The copy was opened before the first one was sent.
    await screen.open({ canSend: true, resume: { id: kept.id, state: kept.state as never } });
    await page.waitForSelector(".tpl-paper .ProseMirror");
    await quiet();
    await button("Next: signing");
    await has("1 envelope goes to 3 people by email.");
    await button("Send 1 envelope");
    await has("already made for signing");
    expect(await envelopes()).toHaveLength(1);
  }, 180_000);

  it("a record changed after the documents were looked at stops the sending, and shows them again", async () => {
    await start([t.papers], [t.companies[0]!]);
    await button("Next: signing");
    await has("1 envelope goes to 3 people by email.");
    await db.company.update({ where: { id: t.companies[0]!.id }, data: { name: "ZZ UX TEST Renamed Pte. Ltd." } });
    await button("Send 1 envelope");
    await has("Look at it again before you send.");
    await page.waitForSelector(".tpl-paper .ProseMirror");
    expect(await db.generatedDocument.count({ where: { workspaceId: t.ws.id } })).toBe(0);
    await button("Next: signing");
    await has("1 envelope goes to 3 people by email.");
    await button("Send 1 envelope");
    await has("Sent for signing");
  }, 180_000);

  it("one company that fails does not hold the other up, says why, and can be tried again", async () => {
    await start([t.papers], t.companies);
    await button("Next: signing");
    await has("2 envelopes go to 3 people by email.");
    screen.fail = (name, input) => name === "send-batch-company-action" && (input as { companyId: string }).companyId === t.companies[0]!.id;
    await button("Send 2 envelopes");
    await has("Not everything was sent");
    expect(await said()).toContain("1 envelope sent, 1 not sent.");
    expect((await envelopes()).map(({ companyId }) => companyId)).toEqual([t.companies[1]!.id]);
    screen.fail = null;
    await button("Try again for ZZ UX TEST Kopi Lane Pte. Ltd.");
    await has("2 envelopes sent.");
    expect(await envelopes()).toHaveLength(2);
    expect(failures).toEqual([]);
  }, 180_000);

  it("what it cannot settle is said, and goes to e-signing with everything filled in", async () => {
    await start([t.witnessed], [t.companies[0]!]);
    await button("Next: signing");
    await has("nobody is named where “Witness” signs.");
    await has("1 envelope waits in e-signing for you to finish.");
    expect(await page.$('button[aria-label^="Send"]')).toBeNull();
    await page.locator(".gen-nav ::-p-text(Open in e-signing)").click();
    await page.waitForFunction(() => (window as unknown as { went: string[] }).went.length > 0, { timeout: 30_000 }).catch(async () => { throw new Error("It says: " + (await said())); });
    const [envelope] = await envelopes();
    expect(await page.evaluate(() => (window as unknown as { went: string[] }).went)).toEqual(["/documents/esigning/new?envelope=" + envelope!.id]);
    expect([envelope!.status, envelope!.recipients.length, envelope!.documents.length]).toEqual(["DRAFT", 3, 1]);
  }, 180_000);

  it("somebody who may not send has Save as drafts and no third step", async () => {
    await start([t.papers], [t.companies[0]!], false);
    expect(await said()).not.toMatch(/signing/i);
    await button("Save as drafts");
    await has("Drafts created");
    expect(await envelopes()).toEqual([]);
  }, 180_000);
});
