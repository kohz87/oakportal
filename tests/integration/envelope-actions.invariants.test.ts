import "./load-test-env";
import { existsSync } from "node:fs";
import { rm } from "node:fs/promises";
import { join } from "node:path";
import fc from "fast-check";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { envelopeActions, type EnvelopeAction, type StopKind } from "@/app/(staff)/documents/generate/_lib/envelope-actions";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { chromePath } from "@/lib/pdf/chrome-path";
import { ENVELOPE_STOP_REASONS } from "@/server/generation/signing/envelope-stop";
import { openGenerateScreen, type GenerateScreen } from "../helpers/open-generate-screen";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeSigningBatchFixture } from "./helpers/make-signing-batch-fixture";
import { signingScreenDriver } from "./helpers/signing-screen-driver";

const KINDS: StopKind[] = [...ENVELOPE_STOP_REASONS, "changed", "unknown"];
// What is wrong in each stop, and what each way on puts right by itself or lets the person put right. "again" alone puts nothing right: it helps only where the fault may be over.
const PUTS_RIGHT: Record<EnvelopeAction, readonly StopKind[]> = {
  open: ["blank", "unfinished"],
  take: ["changed"],
  anew: ["gone", "file"],
  drafts: ["crowded", "cancelled", "taken"],
  restart: ["purged", "crowded", "cancelled"],
  // A lost answer or a fault of the moment is over by then.
  again: ["unknown", "taken"],
};

describe("the ways on from a company without its envelope", () => {
  it("every stop has one that can succeed", () => {
    fc.assert(
      fc.property(fc.constantFrom(...KINDS), (kind) => {
        const actions = envelopeActions(kind);
        expect(actions.some((action) => PUTS_RIGHT[action].includes(kind))).toBe(true);
        // What was put right elsewhere is taken from here.
        if (actions.includes("open")) expect(actions.some((action) => action === "again" || action === "take")).toBe(true);
        expect(new Set(actions).size).toBe(actions.length);
      }),
      { numRuns: 200 },
    );
  });
});

// Each of them is pressed in a real Chrome, at each stop that offers it, and has to change the page: one that is there and does nothing holds the company back as much as none.
describe.skipIf(!existsSync(chromePath()))("each way on, pressed in Chrome", () => {
  let browser: Browser;
  let page: Page;
  let screen: GenerateScreen;
  let t: Awaited<ReturnType<typeof makeSigningBatchFixture>>;
  let ctx: Ctx;
  const workspaces: string[] = [];
  const { quiet, has, button, went, start, envelopes } = signingScreenDriver(() => ({ page, screen, ctx }));

  beforeAll(async () => {
    process.env.MAIL_MODE = "outbox";
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
    // A link in a new tab is not answered by the test: it finds no server, and its address is enough.
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage", "--host-resolver-rules=MAP * ~NOTFOUND"] });
  }, 60_000);
  afterAll(async () => {
    await browser?.close();
    for (const id of workspaces) await deleteTestWorkspace(db, id);
  });
  beforeEach(async () => {
    t = await makeSigningBatchFixture("envelope-actions");
    workspaces.push(t.ws.id);
    ctx = t.sender;
    await page?.close();
    page = await browser.newPage();
    page.on("dialog", (dialog) => void dialog.accept());
    await page.setViewport({ width: 1440, height: 1000 });
    screen = await openGenerateScreen(page, () => ctx);
  }, 60_000);

  const KOPI = "ZZ UX TEST Kopi Lane Pte. Ltd.";
  const row = (name: string) => page.evaluateHandle((of) => [...document.querySelectorAll(".made-company")].find((one) => one.getAttribute("aria-label") === of)!.querySelector(".sent-row")!, name);
  const rowSays = async (name: string) => (await row(name)).evaluate((el) => (el as HTMLElement).innerText.replace(/\s+/g, " "));
  // The names of the buttons and links of a row, by what they say.
  const offered = async (name: string) => (await row(name)).$$eval(".acts :is(button, a)", (all) => all.map((one) => one.textContent!.trim()));
  const link = async (name: string, text: string) => {
    const [found] = await (await row(name)).$$(`::-p-xpath(.//a[normalize-space(.)="${text}"])`);
    await found!.click();
  };
  const SAYS: Record<EnvelopeAction, string> = {
    open: "Open the draft",
    take: "Use it as it is now",
    anew: "Make it anew",
    drafts: "Open Generated documents",
    restart: "Start again",
    again: "Try again",
  };
  const isMade = async () => {
    await quiet();
    expect(await rowSays(KOPI)).toContain("Envelope ready in e-signing");
    expect((await envelopes()).filter(({ companyId }) => companyId === t.companies[0]!.id).map(({ status }) => status)).toEqual(["DRAFT"]);
  };
  // The router of the app keeps the page as it is when a link leads to the address it is on.
  const leads = async (path: string) => {
    expect(new URL(page.url()).pathname).not.toBe(path);
    expect(await went()).toEqual([path]);
  };
  const PRESS: Record<EnvelopeAction, () => Promise<void>> = {
    open: async () => {
      const [draft] = await db.generatedDocument.findMany({ where: { workspaceId: t.ws.id, companyId: t.companies[0]!.id } });
      await link(KOPI, "Open the draft");
      const tab = await browser.waitForTarget((one) => one.url().endsWith("/documents/generate?document=" + draft!.id), { timeout: 10_000 });
      await (await tab.page())!.close();
      await page.bringToFront();
    },
    anew: async () => {
      await button("Make it anew: " + KOPI);
      await isMade();
      expect(screen.asked).toContain("remake-batch-draft-action");
    },
    take: async () => {
      await button("Use it as it is now: " + KOPI);
      await isMade();
      expect((await envelopes()).flatMap(({ documents }) => documents.map(({ fileName }) => fileName))).toContain("ZZ Another name.pdf");
    },
    drafts: async () => {
      await link(KOPI, "Open Generated documents");
      await leads("/documents/generated");
    },
    restart: async () => {
      await Promise.all([page.waitForNavigation({ timeout: 10_000 }), link(KOPI, "Start again")]);
      const { pathname, searchParams } = new URL(page.url());
      expect([pathname, searchParams.get("companyId")]).toEqual(["/documents/generate", t.companies[0]!.id]);
      // The page as this address opens it, in the same tab: with the company, and nothing of the batch before.
      await screen.open({ canSend: true, initialCompanyId: t.companies[0]!.id });
      await has("Add at least one document to continue.");
      expect(await page.$(".sent-row")).toBeNull();
    },
    again: async () => {
      await button("Try again: " + KOPI);
      await isMade();
    },
  };

  // Both companies stop there, once: what is wrong is over when something is pressed, unless pressing it is what puts it right.
  const bring = async (kind: StopKind) => {
    await start([t.papers], t.companies);
    await button("Generate");
    await has("Documents generated");
    const stopped = new Set<string>();
    if (kind === "unknown") screen.fail = (name) => name === "make-batch-envelope-action";
    else if (kind === "changed") await db.generatedDocument.updateMany({ where: { workspaceId: t.ws.id }, data: { title: "ZZ Another name" } });
    else {
      screen.stop = async ({ batchId, companyId }) => {
        if (stopped.has(companyId)) return null;
        stopped.add(companyId);
        const { generatedDocument: doc } = await db.documentGenerationBatchItem.findFirstOrThrow({ where: { batchId, generatedDocument: { companyId } }, include: { generatedDocument: { include: { pdfFile: true } } } });
        if (kind === "gone") await db.generatedDocument.update({ where: { id: doc!.id }, data: { deletedAt: new Date() } });
        if (kind === "file") await rm(join(process.env.STORAGE_PATH!, doc!.pdfFile!.storageKey));
        return { envelopeId: null, stop: { reason: kind, documentIds: [doc!.id] } };
      };
    }
    await button("Create 2 envelopes in e-signing");
    await has("No envelope yet");
    await quiet();
    screen.fail = null;
    expect(await offered(KOPI)).toEqual(envelopeActions(kind).map((action) => SAYS[action]));
  };

  // Opening a draft leaves the page as it is, so it goes with the next one.
  const WAYS = KINDS.flatMap((kind) => envelopeActions(kind).filter((action) => action !== "open").map((action) => [kind, action] as const));
  it.each(WAYS)("%s: %s", async (kind, action) => {
    await bring(kind);
    if (envelopeActions(kind).includes("open")) await PRESS.open();
    await PRESS[action]();
  }, 120_000);
});
