import "./load-test-env";
import { existsSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { shortCompanyName } from "@/lib/labels/short-company-name";
import { db } from "@/lib/db/client";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { removePerson } from "@/lib/live-doc/people/remove-person";
import { repeatedSections } from "@/lib/live-doc/people/repeated-sections";
import { chromePath } from "@/lib/pdf/chrome-path";
import { saveLiveDocument } from "@/server/generation/live/save-live-document";
import { createPartial } from "@/server/templates/create-partial";
import { createTemplate } from "@/server/templates/create-template";
import { updatePartial } from "@/server/templates/update-partial";
import { openGenerateScreen, type GenerateScreen } from "../helpers/open-generate-screen";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeSigningBatchFixture } from "./helpers/make-signing-batch-fixture";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";
import { signingScreenDriver } from "./helpers/signing-screen-driver";

// The page's side of the seal (docs/INVARIANTS.md): something changes on the way, or an answer is lost. What an envelope holds is what this person had on the screen last. In a real Chrome with the real server functions behind it: skipped when Chrome is not installed. No server and no network.
describe.skipIf(!existsSync(chromePath()))("Create envelope in Chrome, after something changed", () => {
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
    t = await makeSigningBatchFixture("batch-envelope-changes-browser");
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

  const { quiet, said, has, button, start, look, envelopes } = signingScreenDriver(() => ({ page, screen, ctx }));
  const drafts = () => db.generatedDocument.findMany({ where: { workspaceId: t.ws.id, deletedAt: null }, orderBy: { createdAt: "asc" } });
  const gone = () => page.waitForFunction(() => (window as unknown as { went: string[] }).went.length > 0, { timeout: 30_000 }).catch(async () => { throw new Error("It says: " + (await said())); });
  const CREATE = "Create envelope in e-signing";
  const KOPI = "ZZ UX TEST Kopi Lane Pte. Ltd.";
  const rename = (at: number, name: string) => db.company.update({ where: { id: t.companies[at]!.id }, data: { name } });
  const paper = () => page.$eval(".tpl-paper .ProseMirror", (el) => el.textContent!);
  const answer = async (key: string, day: string) => {
    const box = `[data-live-key="${key}"] :is(input:not([type=hidden]),select,textarea)`;
    await page.$eval(box, (el) => el.scrollIntoView({ block: "center" }));
    await page.click(box, { count: 3 });
    await page.keyboard.type(day);
    await page.keyboard.press("Tab");
    await quiet();
  };
  const DATES = { masterValues: { "meeting.date": "2027-01-15", "return.date": "2027-01-20" } };
  const generated = async (count: number) => {
    await button("Generate");
    await has("Documents generated");
    await quiet();
    expect(await drafts()).toHaveLength(count);
  };

  it("a record changed before Generate is said once, with each document it changed", async () => {
    await start([t.papers, t.minutes], [t.companies[0]!]);
    await look("ZZ UX TEST Minutes to sign");
    await look("ZZ UX TEST Resolution to sign");
    await rename(0, "ZZ UX TEST Changed Pte. Ltd.");
    await button("Generate");
    const short = shortCompanyName(KOPI);
    await has("ZZ UX TEST Resolution to sign for " + short + " and ZZ UX TEST Minutes to sign for " + short + ". Look at them again before you generate.");
    expect(await drafts()).toEqual([]);
    expect(await paper()).toContain("ZZ UX TEST Changed Pte. Ltd.");
    await look("ZZ UX TEST Minutes to sign");
    expect(await paper()).toMatch(/^Minutes of ZZ UX TEST Changed/);
    await generated(2);
    await button(CREATE);
    await gone();
    for (const { status, content } of await drafts()) expect([status, content.includes("ZZ UX TEST Changed")]).toEqual(["FINALIZED", true]);
  }, 180_000);

  it("a change read in the background, in a document that is not on the screen, is shown before it is made", async () => {
    await start([t.letterAsking, t.minutes], [t.companies[0]!], DATES);
    await look("ZZ UX TEST Minutes to sign");
    await look("ZZ UX TEST Cover letter");
    await rename(0, "ZZ UX TEST Changed Pte. Ltd.");
    // An answer changes, so the documents are read again.
    await answer("return.date", "2027-01-25");
    await button("Generate");
    await has("Minutes to sign for " + shortCompanyName(KOPI) + ". Look at it again before you generate.");
  }, 180_000);

  it("another standard clause is shown before it is made, also when an answer was changed in between", async () => {
    const line = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
    const role = await makeRole(t.ws.id, [["partials", "CREATE"], ["partials", "READ"], ["partials", "UPDATE"], ["templates", "READ"], ["templates", "CREATE"], ["templates", "UPDATE"]]);
    const user = await makeUser({ name: "ZZ UX TEST Clause maker" });
    await makeMembership(user.id, t.ws.id, role.id);
    const maker = personCtx(user.id, t.ws.id, role.id);
    const data = { name: "zz-clause", displayName: "ZZ clause", category: "AGREEMENT" };
    const { id } = (await createPartial(maker, { ...data, contentJson: { type: "doc", content: [line("The fee is one hundred dollars.")] } })).value;
    const directors = (t.papers.contentJson as { content: object[] }).content.at(-1)!;
    const agreement = (await createTemplate(t.maker, { name: "ZZ UX TEST Agreement", category: "RESOLUTION", pageSize: "A4", contentJson: { type: "doc", content: [line("The parties agree."), line("{{> zz-clause}}"), directors] } })).value;
    await start([t.letterAsking, agreement], [t.companies[0]!], DATES);
    await look("ZZ UX TEST Agreement");
    await look("ZZ UX TEST Cover letter");
    await updatePartial(maker, id, { ...data, contentJson: { type: "doc", content: [line("The fee is nine thousand dollars.")] } });
    await answer("return.date", "2027-01-25");
    await button("Generate");
    await has("Look at it again before you generate.");
    expect(await paper()).toContain("nine thousand");
  }, 180_000);

  it("a draft a colleague wrote in after it was made is said first, and what goes in is what was taken", async () => {
    await start([t.papers], [t.companies[0]!]);
    await generated(1);
    const write = async (from: string, to: string) => {
      const [doc] = await drafts();
      await saveLiveDocument(t.full, { documentId: doc!.id, revision: doc!.revision, liveState: doc!.liveState, contentJson: JSON.parse(JSON.stringify(doc!.contentJson).replace(from, to)) as unknown });
    };
    await write("the accounts be approved", "the company be sold");
    await button(CREATE);
    await has("is not as you saw it (the wording). No envelope was made yet.");
    expect(await page.$$eval("a", (all) => all.map((one) => one.textContent))).toContain("Open the draft");
    await write("the company be sold", "the company be closed");
    await button("Use it as it is now: " + KOPI);
    await quiet();
    expect(await envelopes()).toEqual([]);
    await button("Use it as it is now: " + KOPI);
    await gone();
    expect(await envelopes()).toHaveLength(1);
    expect((await drafts())[0]!.content).toContain("the company be closed");
  }, 180_000);

  it("a signer taken out of the draft: that somebody else signs now is said, and it is made so", async () => {
    await start([t.papers], [t.companies[0]!]);
    await generated(1);
    const [doc] = await drafts();
    const whole = { doc: doc!.contentJson, state: doc!.liveState } as never as LiveDocument;
    const list = Object.keys(whole.state.people).find((one) => repeatedSections(whole.state, one).length > 0)!;
    const live = removePerson(whole, list, whole.state.people[list]!.at(-1)!.key);
    await saveLiveDocument(t.full, { documentId: doc!.id, revision: doc!.revision, liveState: live.state, contentJson: live.doc });
    await button(CREATE);
    await has("Who signs is not as you saw it");
    await button("Use it as it is now: " + KOPI);
    await gone();
    expect((await envelopes()).map(({ recipients }) => recipients.length)).toEqual([2]);
  }, 180_000);

  it.each(["start-generation-batch-action", "generate-batch-item-action", "make-batch-envelope-action"])("an answer lost on the way holds nothing back, and nothing is there twice: %s", async (lost) => {
    await start([t.papers], [t.companies[0]!]);
    let count = 0;
    screen.lose = (name) => name === lost && count++ === 0;
    await button("Generate");
    await quiet();
    if (lost.startsWith("start")) await button("Generate");
    if (lost.startsWith("generate")) await button("Read again and make " + (await drafts())[0]!.title);
    await quiet();
    await button(CREATE);
    if (lost.startsWith("make")) {
      await has("there is never a second one");
      await button("Try again: " + KOPI);
    }
    await gone();
    expect([(await envelopes()).length, (await drafts()).length]).toEqual([1, 1]);
  }, 180_000);
});
