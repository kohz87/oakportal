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
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeSigningBatchFixture } from "./helpers/make-signing-batch-fixture";
import { signingScreenDriver } from "./helpers/signing-screen-driver";

const asks = vi.hoisted(() => ({ ctx: null as unknown }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => asks.ctx }));
vi.mock("next/cache", () => ({ revalidatePath: () => undefined }));

const NAME = "ZZ Tan Siti";
const ASKED = NAME + " is here twice: Director, and Shareholder recorded by name only. Same person?";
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
  const gone = (text: string) => page.waitForFunction((words) => !document.body.innerText.includes(words), { timeout: 30_000 }, text);

  it.each([1440, 720])("Generate documents asks, takes yes and Undo, and keeps what was typed, at %i px", async (width) => {
    await open(width);
    screen = await openGenerateScreen(page, () => ctx);
    await start([paper], [t.companies[1]!]);
    if (width < 1000) await page.$$eval("[role=radio], .live-view button", (all) => (all.find((one) => one.textContent === "People and sections") as HTMLElement).click());
    await has(ASKED);
    expect(await isWide()).toBe(false);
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
    await button("Undo: " + NAME);
    await has(ASKED);
    expect(await signers()).toHaveLength(2);
    expect((await contactsNow())[0]).toBeNull();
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
