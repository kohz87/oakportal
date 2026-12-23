import "./load-test-env";
import { existsSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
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
import { makeSigningBatchFixture } from "./helpers/make-signing-batch-fixture";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";
import { signingScreenDriver } from "./helpers/signing-screen-driver";

// The page's side of the seal (docs/INVARIANTS.md), in a real Chrome: what was not on the screen is said before it goes, and every stop has a way on from the page. No server and no network.
describe.skipIf(!existsSync(chromePath()))("Send for signing in Chrome: what was drawn, and the ways on", () => {
  let browser: Browser;
  let page: Page;
  let screen: GenerateScreen;
  let t: Awaited<ReturnType<typeof makeSigningBatchFixture>>;
  let ctx: Ctx;
  const workspaces: string[] = [];
  const { quiet, said, has, button, buttons, start, look, envelopes } = signingScreenDriver(() => ({ page, screen, ctx }));
  const KOPI = "ZZ UX TEST Kopi Lane Pte. Ltd.";
  const HARBOUR = "ZZ UX TEST Harbour Kite Pte. Ltd.";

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
    t = await makeSigningBatchFixture("signing-seal-browser");
    workspaces.push(t.ws.id);
    ctx = t.sender;
    await page?.close();
    page = await browser.newPage();
    page.on("dialog", (dialog) => void dialog.accept());
    await page.setViewport({ width: 1440, height: 1000 });
    screen = await openGenerateScreen(page, () => ctx);
  }, 60_000);

  const drafts = () => db.generatedDocument.findMany({ where: { workspaceId: t.ws.id, deletedAt: null }, orderBy: { createdAt: "asc" } });
  const tabs = () => page.$$eval('[role="tab"]', (all) => all.map((one) => one.getAttribute("aria-label")));

  it("another standard clause is shown before it goes, also when an answer was changed in between", async () => {
    const line = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
    const role = await makeRole(t.ws.id, [["partials", "CREATE"], ["partials", "READ"], ["partials", "UPDATE"], ["templates", "READ"], ["templates", "CREATE"], ["templates", "UPDATE"]]);
    const user = await makeUser({ name: "ZZ UX TEST Clause maker" });
    await makeMembership(user.id, t.ws.id, role.id);
    const maker = personCtx(user.id, t.ws.id, role.id);
    const data = { name: "zz-clause", displayName: "ZZ clause", category: "AGREEMENT" };
    const { id } = (await createPartial(maker, { ...data, contentJson: { type: "doc", content: [line("The fee is one hundred dollars.")] } })).value;
    const directors = (t.papers.contentJson as { content: object[] }).content.at(-1)!;
    const agreement = (await createTemplate(t.maker, { name: "ZZ UX TEST Agreement", category: "RESOLUTION", pageSize: "A4", contentJson: { type: "doc", content: [line("The parties agree."), line("{{> zz-clause}}"), directors] } })).value;
    await start([t.letterAsking, agreement], [t.companies[0]!], { masterValues: { "meeting.date": "2027-01-15", "return.date": "2027-01-20" } });
    await look("ZZ UX TEST Agreement");
    await look("ZZ UX TEST Cover letter");
    await updatePartial(maker, id, { ...data, contentJson: { type: "doc", content: [line("The fee is nine thousand dollars.")] } });
    const box = `[data-live-key="return.date"] :is(input:not([type=hidden]),select,textarea)`;
    await page.$eval(box, (el) => el.scrollIntoView({ block: "center" }));
    await page.click(box, { count: 3 });
    await page.keyboard.type("2027-01-25");
    await page.keyboard.press("Tab");
    await quiet();
    await button("Next: signing");
    await has("Look at it again before you send.");
    expect(await page.$eval(".tpl-paper .ProseMirror", (el) => el.textContent)).toContain("nine thousand");
  }, 180_000);

  it("a document nobody opened is marked, and Send asks once before it goes", async () => {
    await start([t.papers, t.minutes], t.companies);
    expect((await tabs())[1]).toBe("ZZ UX TEST Minutes to sign, Not opened yet");
    await button("Next: signing");
    await has("2 envelopes go to 3 people by email.");
    await has("Not opened yet");
    await button("Send 2 envelopes");
    await has("3 documents haven’t been opened. Send them all the same?");
    expect(await drafts()).toEqual([]);
    await button("Look first");
    await has("Minutes of " + KOPI);
    expect((await tabs())[1]).toBe("ZZ UX TEST Minutes to sign, Complete");
    await button("Next: signing");
    await button("Send 2 envelopes");
    await has("2 documents haven’t been opened. Send them all the same?");
    await button("Send");
    await has("2 envelopes sent.");
    expect((await envelopes()).map(({ status }) => status)).toEqual(["SENT", "SENT"]);
  }, 180_000);

  it("Send it like this waits until the document is drawn; one that cannot be drawn is opened first", async () => {
    for (const draws of ["wait", "fail"] as const) {
      await db.company.update({ where: { id: t.companies[1]!.id }, data: { name: HARBOUR } });
      await start([t.papers], t.companies);
      await page.evaluate((how) => void ((window as unknown as { pdf: string }).pdf = how), draws);
      await button("Next: signing");
      await has("2 envelopes go to 3 people by email.");
      await db.company.update({ where: { id: t.companies[1]!.id }, data: { name: "ZZ UX TEST Changed " + draws + " Pte. Ltd." } });
      await button("Send 2 envelopes");
      await button("Send");
      await has("Not everything was sent");
      await button("Try again for " + HARBOUR);
      await has("Send it like this");
      const off = () => page.$$eval("button", (all) => all.find((one) => one.textContent === "Send it like this")!.disabled);
      expect(await off()).toBe(true);
      if (draws === "wait") await page.evaluate(() => (window as unknown as { drawn: () => void }).drawn());
      else await page.$$eval("a", (all) => all.find((one) => one.textContent === "Open the PDF")!.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })));
      await page.waitForFunction(() => [...document.querySelectorAll("button")].some((one) => one.textContent === "Send it like this" && !one.disabled), { timeout: 5_000 });
    }
  }, 180_000);

  const failedOnce = async () => {
    await start([t.papers], t.companies);
    await button("Next: signing");
    await has("2 envelopes go to 3 people by email.");
    screen.fail = (name) => name === "send-batch-company-action";
    await button("Send 2 envelopes");
    await button("Send");
    await has("Not everything was sent");
    screen.fail = null;
  };

  it("a signer taken out of the draft: who signs now is shown, and it goes so", async () => {
    await failedOnce();
    const [doc] = await drafts();
    const whole = { doc: doc!.contentJson, state: doc!.liveState } as never as LiveDocument;
    const list = Object.keys(whole.state.people).find((one) => repeatedSections(whole.state, one).length > 0)!;
    const out = whole.state.people[list]!.at(-1)!;
    const live = removePerson(whole, list, out.key);
    await saveLiveDocument(t.full, { documentId: doc!.id, revision: doc!.revision, liveState: live.state, contentJson: live.doc });
    await button("Try again for " + KOPI);
    await has("Who signs is not as you saw it");
    await button("Send it like this for " + KOPI);
    await quiet();
    expect((await envelopes()).map(({ status, recipients }) => [status, recipients.map(({ name }) => name).sort()])).toEqual([["SENT", ["ZZ Lim Wei", "ZZ Ong Mei", "ZZ Tan Siti"].filter((name) => name !== (out.fields.name ?? out.fields["director.name"] ?? Object.values(out.fields)[0])!.value)]]);
  }, 180_000);

  it("an address taken from the record meanwhile: the draft opens from here, and goes once it is filled in", async () => {
    await start([t.papers], t.companies);
    await button("Next: signing");
    await has("2 envelopes go to 3 people by email.");
    await db.companyAddress.deleteMany({ where: { companyId: t.companies[1]!.id } });
    await button("Send 2 envelopes");
    await button("Send");
    await has("Not everything was sent");
    await button("Try again for " + HARBOUR);
    await has("still has 1 blank");
    const doc = (await drafts()).find(({ companyId }) => companyId === t.companies[1]!.id)!;
    expect(await page.$$eval("a", (all) => all.map((one) => one.getAttribute("href")))).toContain("/documents/generated/" + doc.id + "/edit");
    const state = doc.liveState as unknown as LiveDocument["state"];
    const field = state.fields["company.registeredAddress"]!;
    await saveLiveDocument(t.full, { documentId: doc.id, revision: doc.revision, contentJson: doc.contentJson, liveState: { ...state, fields: { ...state.fields, "company.registeredAddress": { ...field, value: "9 ZZ Street", source: "person", sourceNote: null } } } });
    await button("Try again for " + HARBOUR);
    await button("Send it like this for " + HARBOUR);
    await has("2 envelopes sent.");
  }, 180_000);

  it("a draft in the recycle bin is made anew from here", async () => {
    await failedOnce();
    const [doc] = await drafts();
    await db.generatedDocument.update({ where: { id: doc!.id }, data: { deletedAt: new Date() } });
    await button("Try again for " + KOPI);
    await has("deleted");
    await button("Make it anew for " + KOPI);
    await quiet();
    expect((await envelopes()).map(({ status, companyId }) => [status, companyId])).toEqual([["SENT", t.companies[0]!.id]]);
  }, 180_000);

  it("a company can be left out, and its drafts stay", async () => {
    await failedOnce();
    await button("Leave out " + KOPI);
    await has("Left out");
    expect(await buttons()).not.toContain("Try again for " + KOPI);
    await button("Try again for " + HARBOUR);
    await has("1 envelope sent");
    expect(await drafts()).toHaveLength(2);
    expect((await said()).includes("not sent")).toBe(false);
  }, 180_000);

  it("left out after a lost answer, it is not said that nothing went", async () => {
    await start([t.papers], t.companies);
    await button("Next: signing");
    await has("2 envelopes go to 3 people by email.");
    screen.lose = (name) => name === "send-batch-company-action";
    await button("Send 2 envelopes");
    await button("Send");
    await has("it is not known if this went out");
    await quiet();
    await button("Leave out " + KOPI);
    await has("It may have gone out already: look in E-signing.");
    expect(await envelopes()).toHaveLength(2);
  }, 180_000);
});
