import "./load-test-env";
import { existsSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { chromePath } from "@/lib/pdf/chrome-path";
import { saveLiveDocument } from "@/server/generation/live/save-live-document";
import { openGenerateScreen, type GenerateScreen } from "../helpers/open-generate-screen";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeSigningBatchFixture } from "./helpers/make-signing-batch-fixture";
import { signingScreenDriver } from "./helpers/signing-screen-driver";

// Send for signing in a real Chrome when something changes on the way, or an answer of the server is lost: what goes out is what this person had on the screen last
// (docs/INVARIANTS.md). No server and no network.
describe.skipIf(!existsSync(chromePath()))("Send for signing in Chrome, after something changed", () => {
  let browser: Browser;
  let page: Page;
  let screen: GenerateScreen;
  let t: Awaited<ReturnType<typeof makeSigningBatchFixture>>;
  let ctx: Ctx;
  const workspaces: string[] = [];
  const { quiet, said, has, button, buttons, went, start, look, envelopes } = signingScreenDriver(() => ({ page, screen, ctx }));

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
    t = await makeSigningBatchFixture("signing-changes-browser");
    workspaces.push(t.ws.id);
    ctx = t.sender;
    await page?.close();
    page = await browser.newPage();
    page.on("dialog", (dialog) => void dialog.accept());
    await page.setViewport({ width: 1440, height: 1000 });
    screen = await openGenerateScreen(page, () => ctx);
  }, 60_000);

  const KOPI = "ZZ UX TEST Kopi Lane Pte. Ltd.";
  const HARBOUR = "ZZ UX TEST Harbour Kite Pte. Ltd.";
  const rename = (at: number, name: string) => db.company.update({ where: { id: t.companies[at]!.id }, data: { name } });
  const drafts = () => db.generatedDocument.findMany({ where: { workspaceId: t.ws.id, deletedAt: null }, orderBy: { createdAt: "asc" } });
  const paper = () => page.$eval(".tpl-paper .ProseMirror", (el) => el.textContent!);

  it("a record changed before Next: signing is shown first, in each document it changed", async () => {
    await start([t.papers, t.minutes], [t.companies[0]!]);
    await look("ZZ UX TEST Minutes to sign");
    await look("ZZ UX TEST Resolution to sign");
    await rename(0, "ZZ UX TEST Changed Pte. Ltd.");
    await button("Next: signing");
    await has("Look at it again before you send.");
    expect(await paper()).toContain("ZZ UX TEST Changed Pte. Ltd.");
    await button("Next: signing");
    await has("Minutes to sign for " + KOPI + " with it. Look at it again before you send.");
    expect(await paper()).toMatch(/^Minutes of ZZ UX TEST Changed/);
    await button("Next: signing");
    await has("1 envelope goes to 3 people by email.");
    await button("Send 1 envelope");
    await quiet();
    for (const { status, content } of await drafts()) expect([status, content.includes("ZZ UX TEST Changed")]).toEqual(["FINALIZED", true]);
  }, 180_000);

  it("a change read in the background, in a document that is not on the screen, is shown before it goes", async () => {
    await start([t.letterAsking, t.minutes], [t.companies[0]!], { masterValues: { "meeting.date": "2027-01-15", "return.date": "2027-01-20" } });
    await look("ZZ UX TEST Minutes to sign");
    await look("ZZ UX TEST Cover letter");
    await rename(0, "ZZ UX TEST Changed Pte. Ltd.");
    // An answer changes, so the documents are read again.
    const box = `[data-live-key="return.date"] :is(input:not([type=hidden]),select,textarea)`;
    await page.$eval(box, (el) => el.scrollIntoView({ block: "center" }));
    await page.click(box, { count: 3 });
    await page.keyboard.type("2027-01-25");
    await page.keyboard.press("Tab");
    await quiet();
    await button("Next: signing");
    await has("Minutes to sign for " + KOPI + " with it. Look at it again before you send.");
  }, 180_000);

  it("Try again shows a document whose record changed, and sends it only when told to", async () => {
    await start([t.papers], t.companies);
    await button("Next: signing");
    await has("2 envelopes go to 3 people by email.");
    await rename(1, "ZZ UX TEST Changed Pte. Ltd.");
    await button("Send 2 envelopes");
    await button("Send");
    await has("Not everything was sent");
    await button("Try again for " + HARBOUR);
    await has("is not as you saw it (its name and Company name). Look at it before it goes out.");
    await quiet();
    expect((await envelopes()).map(({ companyId }) => companyId)).toEqual([t.companies[0]!.id]);
    await button("Send it like this for " + HARBOUR);
    await has("2 envelopes sent.");
    expect((await drafts()).map(({ content }) => content.includes("ZZ UX TEST Changed"))).toEqual([false, true]);
  }, 180_000);

  it("a draft a colleague wrote in after it was made is shown first, and what is sent is what was shown", async () => {
    await start([t.papers], [t.companies[0]!]);
    await button("Next: signing");
    await has("1 envelope goes to 3 people by email.");
    screen.fail = (name) => name === "send-batch-company-action";
    await button("Send 1 envelope");
    await has("Not everything was sent");
    screen.fail = null;
    const write = async (from: string, to: string) => {
      const [doc] = await drafts();
      await saveLiveDocument(t.full, { documentId: doc!.id, revision: doc!.revision, liveState: doc!.liveState, contentJson: JSON.parse(JSON.stringify(doc!.contentJson).replace(from, to)) as unknown });
    };
    await write("the accounts be approved", "the company be sold");
    await button("Try again for " + KOPI);
    await has("is not as you saw it (the wording).");
    expect(await envelopes()).toEqual([]);
    await write("the company be sold", "the company be closed");
    await button("Send it like this for " + KOPI);
    await quiet();
    expect(await envelopes()).toEqual([]);
    await button("Send it like this for " + KOPI);
    await page.waitForFunction(() => (window as unknown as { went: string[] }).went.length > 0, { timeout: 30_000 });
    expect((await envelopes()).map(({ status }) => status)).toEqual(["SENT"]);
    expect((await drafts())[0]!.content).toContain("the company be closed");
  }, 180_000);

  it("an answer lost while a draft was made does not hold its company back for good", async () => {
    await start([t.papers], t.companies);
    await button("Next: signing");
    await has("2 envelopes go to 3 people by email.");
    let lost = 0;
    screen.lose = (name) => name === "generate-batch-item-action" && lost++ === 0;
    await button("Send 2 envelopes");
    await button("Send");
    await has("Not everything was sent");
    await button("Try again for " + KOPI);
    await has("2 envelopes sent.");
    expect(await envelopes()).toHaveLength(2);
    expect(await drafts()).toHaveLength(2);
  }, 180_000);

  it("an answer lost at the start does not hold the batch back: pressing again carries on", async () => {
    await start([t.papers], [t.companies[0]!]);
    await button("Next: signing");
    await has("1 envelope goes to 3 people by email.");
    screen.lose = (name) => name === "start-generation-batch-action";
    await button("Send 1 envelope");
    await quiet();
    screen.lose = null;
    await button("Send 1 envelope");
    await page.waitForFunction(() => (window as unknown as { went: string[] }).went.length > 0, { timeout: 30_000 }).catch(async () => { throw new Error("It says: " + (await said())); });
    const [envelope, ...none] = await envelopes();
    expect([envelope!.status, none, (await drafts()).length]).toEqual(["SENT", [], 1]);
    // One company: straight to its envelope.
    expect(await went()).toEqual(["/documents/esigning/" + envelope!.id]);
  }, 180_000);

  it("one company is held back for e-signing and the others go; it can be taken back", async () => {
    await start([t.papers], t.companies);
    await button("Next: signing");
    await has("2 envelopes go to 3 people by email.");
    await button("Finish this one in e-signing");
    await has("1 envelope waits in e-signing for you to finish.");
    expect(await envelopes()).toEqual([]);
    await button("Send it from here");
    await has("2 envelopes go to 3 people by email.");
    await button("Finish this one in e-signing");
    await button("Send 1 envelope");
    await button("Send");
    await has("1 envelope sent, 1 to finish in e-signing.");
    expect((await envelopes()).map(({ companyId, status }) => [companyId, status])).toEqual([[t.companies[0]!.id, "DRAFT"], [t.companies[1]!.id, "SENT"]]);
  }, 180_000);

  it("a Word document waits for e-signing until it is ticked as only to read", async () => {
    await start([t.papers, t.word], [t.companies[0]!], { masterValues: { "custom.zz_reason": "ZZ" } });
    await button("Next: signing");
    await has("1 envelope waits in e-signing for you to finish.");
    expect((await buttons()).filter((name) => /^Send \d/.test(name))).toEqual([]);
    await page.locator("::-p-aria(Only to read)").click();
    await has("1 envelope goes to 3 people by email.");
    expect(await buttons()).toContain("Send 1 envelope");
  }, 180_000);

  it("the keyboard is at the heading of the new step after Next: signing", async () => {
    await start([t.papers], [t.companies[0]!]);
    await button("Next: signing");
    await has("1 envelope goes to 3 people by email.");
    expect(await page.evaluate(() => document.activeElement?.tagName + " " + document.activeElement?.textContent)).toBe("H2 Send for signing");
  }, 180_000);
});
