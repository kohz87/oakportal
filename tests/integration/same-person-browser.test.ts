import "./load-test-env";
import { existsSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { chromePath } from "@/lib/pdf/chrome-path";
import { createTemplate } from "@/server/templates/create-template";
import { openEnvelopeScreen } from "../helpers/open-envelope-screen";
import { openGenerateScreen, type GenerateScreen } from "../helpers/open-generate-screen";
import { showScreenCode } from "../helpers/show-screen-code";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeSigningBatchFixture } from "./helpers/make-signing-batch-fixture";
import { questionReadWhole } from "./helpers/question-read-whole";
import { signingScreenDriver } from "./helpers/signing-screen-driver";

const asks = vi.hoisted(() => ({ ctx: null as unknown }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => asks.ctx }));
vi.mock("next/cache", () => ({ revalidatePath: () => undefined }));

const NAME = "ZZ Tan Siti";
const ASKED = "The name " + NAME + " is here twice: Director, ID ending 567D; Shareholder, no ID number. Same person?";
const NOW_ONE = "The two entries of " + NAME + " are one now.";

// The whole way of "Same person?" in a real Chrome with the real server functions behind it: skipped when Chrome is not installed. No server and no network.
describe.skipIf(!existsSync(chromePath()))("one name twice, said once", () => {
  let browser: Browser;
  let page: Page;
  let screen: GenerateScreen;
  let t: Awaited<ReturnType<typeof makeSigningBatchFixture>>;
  let ctx: Ctx;
  let companyId = "";
  let paper: { id: string };
  const failures: string[] = [];

  beforeAll(async () => {
    process.env.MAIL_MODE = "outbox";
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    t = await makeSigningBatchFixture("same-person-browser");
    ctx = { ...t.sender, actorName: "ZZ UX TEST Sender" };
    asks.ctx = ctx;
    await db.rolePermission.createMany({ data: [{ roleId: ctx.roleId!, resource: "companies", action: "UPDATE" }] as never });
    companyId = t.companies[1]!.id;
    await db.companyShareholder.create({ data: { workspaceId: t.ws.id, companyId, name: NAME.toUpperCase(), shareholderType: "INDIVIDUAL", numberOfShares: 100 } });
    const sign = (id: string, repeat: "directors" | "shareholders", role: string): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, role, "on"), repeat }, content: [{ type: "oakSignature", attrs: { role, fields: ["signature", "name", "date"] } }] });
    const line: TiptapNode = { type: "paragraph", content: [{ type: "text", text: "{{company.name}} agrees." }] };
    paper = (await createTemplate(t.maker, { name: "ZZ UX TEST Agreement of both", category: "RESOLUTION", pageSize: "A4", contentJson: { type: "doc", content: [line, sign("one", "directors", "Director"), sign("two", "shareholders", "Shareholder")] } })).value;
  }, 90_000);
  afterAll(async () => {
    await browser?.close();
    await deleteTestWorkspace(db, t.ws.id);
  });
  const open = async (width: number) => {
    await page?.close();
    page = await browser.newPage();
    page.on("dialog", (dialog) => void dialog.accept());
    page.on("pageerror", (error) => failures.push(String(error)));
    await page.setViewport({ width, height: 1000 });
  };
  const { quiet, said, has, button, buttons, start, envelopes } = signingScreenDriver(() => ({ page, screen, ctx }));
  const holder = () => db.companyShareholder.findFirstOrThrow({ where: { companyId } });
  const contactsNow = async () => [(await holder()).contactId, (await db.companyOfficer.findFirstOrThrow({ where: { companyId } })).contactId];
  const isWide = () => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  // Regression (second walk, B): the question was cut before its last words, so "Yes, one person" answered something nobody saw.
  const readWhole = async (what: string) => {
    const before = page.viewport()!;
    for (const width of [1440, 1920, 720, 390]) {
      await page.setViewport({ width, height: 1000 });
      if (what === "generate" && width < 1000) await page.$$eval("[role=radio], .live-view button", (all) => (all.find((one) => one.textContent === "People and sections") as HTMLElement | undefined)?.click());
      await new Promise((done) => setTimeout(done, 300));
      expect([what, width, await questionReadWhole(page)]).toEqual([what, width, []]);
      if (process.env.ZZ_SHOTS) await (await page.$(".same-person.boxed"))!.screenshot({ path: process.env.ZZ_SHOTS + "/" + what + "-" + width + ".png" });
    }
    await page.setViewport(before);
  };
  const gone = (text: string) => page.waitForFunction((words) => !document.body.innerText.includes(words), { timeout: 30_000 }, text);

  it.each([1440, 720])("Generate documents asks, takes yes and Undo, and keeps what was typed, at %i px", async (width) => {
    await open(width);
    screen = await openGenerateScreen(page, () => ctx);
    await start([paper], [t.companies[1]!]);
    if (width < 1000) await page.$$eval("[role=radio], .live-view button", (all) => (all.find((one) => one.textContent === "People and sections") as HTMLElement).click());
    await has(ASKED);
    expect(await isWide()).toBe(false);
    if (width > 1000) await readWhole("generate");
    if (width > 1000) {
      await page.click(".tpl-paper .ProseMirror p");
      await page.keyboard.type("ZZ typed by hand ");
      await quiet();
    }
    // On the narrow one the shareholder is switched off by hand first, which stays so too.
    const switches = () => page.$$eval(".live-people [role=switch]", (all) => all.map((one) => (one as HTMLInputElement).checked ?? one.getAttribute("aria-checked") === "true"));
    if (width < 1000) {
      await page.$$eval(".live-people [role=switch]", (all) => (all[1] as HTMLElement).click());
      await quiet();
    }
    const set = await switches();
    expect(set).toEqual([true, width > 1000]);
    await button("Yes, one person: " + NAME);
    await has(NOW_ONE);
    await quiet();
    const [held, post] = await contactsNow();
    expect(held).toBe(post);
    expect(held).not.toBeNull();
    expect(await said()).not.toContain("Same person?");
    if (width > 1000) expect(await page.$eval(".tpl-paper .ProseMirror", (el) => el.textContent)).toContain("ZZ typed by hand");
    // Each of the two lists has them once, on or off as before.
    expect(await switches()).toEqual(set);
    await button("Undo: " + NAME);
    await has(ASKED);
    await quiet();
    expect((await contactsNow())[0]).toBeNull();
    expect(await switches()).toEqual(set);
    if (width > 1000) expect(await page.$eval(".tpl-paper .ProseMirror", (el) => el.textContent)).toContain("ZZ typed by hand");
    expect(failures).toEqual([]);
  }, 180_000);

  it("the company's page asks in a narrow card too, with a long name", async () => {
    const long = "ZZ UX TEST Aster Quillfeather Montgomery binte Harbourbright";
    const known = { questions: [{ keys: ["officer:o1", "shareholder:h1"], name: long, text: "The name " + long + " is here twice: Director, an ID number that can't be compared; Shareholder, no ID number.", isCompany: false, hasContact: false, mergeOnly: false }], joined: [], mayJoin: true, mayMakeContact: true, mayReadContacts: true };
    await open(1440);
    const code = `import "@/styles/index.css"; import { createRoot } from "react-dom/client"; import { SummaryPeopleCard } from "@/app/(staff)/companies/[id]/_components/SummaryPeopleCard";
      createRoot(document.getElementById("app")).render(<div id="zz" style={{ width: 289 }}><SummaryPeopleCard companyId="c1" view={{ officers: [], shareholders: [] }} same={${JSON.stringify(known)}} /></div>);`;
    await (await showScreenCode(page, { code, action: () => "export const joinSamePersonAction = 1, undoSamePersonAction = 1, loadSamePersonAction = 1;", address: "/companies/c1" }))();
    await page.waitForSelector(".same-person");
    // 289 px is what the card has at 1440.
    for (const width of [230, 289, 345, 420, 640]) {
      await page.$eval("#zz", (el, px) => { (el as HTMLElement).style.width = px + "px"; }, width);
      expect([width, await questionReadWhole(page)]).toEqual([width, []]);
      if (process.env.ZZ_SHOTS) await (await page.$("#zz"))!.screenshot({ path: process.env.ZZ_SHOTS + "/company-" + width + ".png" });
    }
  }, 60_000);

  it("nobody is held up: the envelope is made with two signers, who are one after a yes, and two again after Undo", async () => {
    await open(1440);
    screen = await openGenerateScreen(page, () => ctx);
    await start([paper], [t.companies[1]!]);
    await button("Generate");
    await has("Documents generated");
    await button("Create envelope in e-signing");
    await page.waitForFunction(() => (window as unknown as { went: string[] }).went.length > 0, { timeout: 30_000 });
    const [envelope] = await envelopes();
    expect(envelope!.recipients).toHaveLength(2);

    await open(1440);
    await openEnvelopeScreen(page, ctx, envelope!.id);
    await has(ASKED);
    const signers = async () => (await buttons()).filter((name) => name.startsWith("Edit "));
    expect(await signers()).toHaveLength(2);
    await readWhole("signers");
    // The same address for both is refused with the reason, and the button is there.
    await button("Edit " + envelope!.recipients.find(({ email }) => !email)!.name);
    const email = envelope!.recipients.find((one) => one.email)!.email!;
    await page.type('form[aria-label^="Edit"] input[type=email]', email);
    await page.keyboard.press("Enter");
    await has("An envelope is sent once to each address, so one of the two would never be asked to sign.");
    await page.click('form[aria-label^="Edit"] .same-person button');
    await has(NOW_ONE);
    await page.waitForFunction(() => [...document.querySelectorAll("button")].filter((one) => one.getAttribute("aria-label")?.startsWith("Edit ")).length === 1, { timeout: 30_000 });
    expect(await said()).toContain(email);
    expect(await said()).toContain("Director, Shareholder");
    await button("Undo: " + NAME);
    await has(ASKED);
    expect(await signers()).toHaveLength(2);
    expect((await contactsNow())[0]).toBeNull();
    await button("Yes, one person: " + NAME);
    await has(NOW_ONE);
    // A draft made meanwhile is named before Undo; Cancel leaves everything as it is.
    const made = await db.esigningEnvelope.create({ data: { workspaceId: t.ws.id, companyId, createdById: ctx.userId!, title: "ZZ Draft of both", status: "DRAFT", certificateId: "zz-same-person", recipients: { create: { type: "SIGNER", name: NAME, colorTag: "#336699", contactId: (await contactsNow())[0] } } } });
    await button("Undo: " + NAME);
    await has("1 draft envelope was made while they were one. The signers there stay as they are, so look who signs: ZZ Draft of both");
    expect(await isWide()).toBe(false);
    await button("Cancel");
    expect((await contactsNow())[0]).not.toBeNull();
    await button("Undo: " + NAME);
    await has("ZZ Draft of both");
    await page.$$eval("[role=dialog] button", (all) => (all.find((one) => one.textContent === "Undo") as HTMLElement).click());
    await has(ASKED);
    const second = await browser.newPage();
    await openEnvelopeScreen(second, ctx, made.id);
    const line = NAME + " was one person when this envelope was made and is two now. Look who signs.";
    await second.waitForFunction((words) => document.body.innerText.includes(words), { timeout: 30_000 }, line);
    await second.$$eval("button", (all) => (all.find((one) => one.textContent === "The signers are right") as HTMLElement).click());
    await second.waitForFunction((words) => !document.body.innerText.includes(words), { timeout: 30_000 }, line);
    await second.close();
    expect(await db.auditLog.count({ where: { resourceId: made.id, action: "ESIGNING_SIGNERS_CONFIRMED" } })).toBe(1);
    await button("Yes, one person: " + NAME);
    await has(NOW_ONE);
    const before = await db.esigningDocumentFieldDefinition.count({ where: { envelopeId: envelope!.id } });
    await page.$$eval("button", (all) => (all.find((one) => /^Next/.test(one.textContent ?? "")) as HTMLElement).click());
    await gone("Who signs");
    await vi.waitFor(async () => expect(await db.esigningEnvelopeRecipient.count({ where: { envelopeId: envelope!.id } })).toBe(1), { timeout: 30_000 });
    await vi.waitFor(async () => expect(await db.esigningDocumentFieldDefinition.count({ where: { envelopeId: envelope!.id } })).toBe(before), { timeout: 30_000 });
    expect(before).toBeGreaterThan(1);
    expect(failures).toEqual([]);
  }, 240_000);
});
