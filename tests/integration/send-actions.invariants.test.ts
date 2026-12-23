import "./load-test-env";
import { existsSync } from "node:fs";
import { rm } from "node:fs/promises";
import { join } from "node:path";
import fc from "fast-check";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { sendActions, type SendAction, type StopKind } from "@/app/(staff)/documents/generate/_lib/send-actions";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { chromePath } from "@/lib/pdf/chrome-path";
import { SEND_STOP_REASONS } from "@/server/generation/signing/send-stop";
import { openGenerateScreen, type GenerateScreen } from "../helpers/open-generate-screen";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeSigningBatchFixture } from "./helpers/make-signing-batch-fixture";
import { signingScreenDriver } from "./helpers/signing-screen-driver";

const KINDS: StopKind[] = [...SEND_STOP_REASONS, "unmade", "unknown"];
// What is wrong in each stop, and what each way on puts right by itself or lets the person put right. "again" alone puts nothing right: it helps only where the fault may be over.
const PUTS_RIGHT: Record<SendAction, readonly StopKind[]> = {
  open: ["blank", "unfinished", "places"],
  anew: ["gone", "file"],
  esign: ["places", "word"],
  emails: ["emails"],
  drafts: ["discarded"],
  restart: ["purged", "unmade"],
  // A lost answer or a fault of the moment is over by then.
  again: ["unknown"],
  leave: [],
};

describe("the ways on from a company that did not go out", () => {
  it("every stop has one that can succeed, and the company can always be left out", () => {
    fc.assert(
      fc.property(fc.constantFrom(...KINDS), (kind) => {
        const actions = sendActions(kind);
        expect(actions.some((action) => PUTS_RIGHT[action].includes(kind))).toBe(true);
        expect(actions.at(-1)).toBe("leave");
        // What was put right elsewhere is sent from here.
        if (actions.includes("open") || actions.includes("emails")) expect(actions).toContain("again");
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
  const { quiet, has, button, went, type, start, envelopes } = signingScreenDriver(() => ({ page, screen, ctx }));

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
    t = await makeSigningBatchFixture("send-actions");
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
  const row = (name: string) => page.evaluateHandle((of) => [...document.querySelectorAll(".sent-row")].find((one) => one.querySelector("b")!.textContent === of)!, name);
  const rowSays = async (name: string) => (await row(name)).evaluate((el) => (el as HTMLElement).innerText.replace(/\s+/g, " "));
  // The names of the buttons and links of a row, by what they say.
  const offered = async (name: string) => (await row(name)).$$eval(".acts :is(button, a)", (all) => all.map((one) => one.textContent!.trim()));
  const link = async (name: string, text: string) => {
    const [found] = await (await row(name)).$$(`::-p-xpath(.//a[normalize-space(.)="${text}"])`);
    await found!.click();
  };
  const SAYS: Record<SendAction, string | null> = {
    open: "Open the draft",
    anew: "Make it anew",
    esign: "Finish in e-signing",
    // The boxes with their emails.
    emails: null,
    drafts: "Open Generated documents",
    restart: "Make the documents again",
    again: "Try again",
    leave: "Leave out",
  };
  const goesOut = async () => {
    await quiet();
    expect(await rowSays(KOPI)).toMatch(/ Sent$/);
    expect((await envelopes()).map(({ companyId, status }) => [companyId, status])).toEqual([[t.companies[0]!.id, "SENT"]]);
  };
  // The router of the app keeps the page as it is when a link leads to the address it is on.
  const leads = async (path: string) => {
    expect(new URL(page.url()).pathname).not.toBe(path);
    expect(await went()).toEqual([path]);
  };
  const PRESS: Record<SendAction, () => Promise<void>> = {
    open: async () => {
      const [draft] = await db.generatedDocument.findMany({ where: { workspaceId: t.ws.id, companyId: t.companies[0]!.id } });
      await link(KOPI, "Open the draft");
      const tab = await browser.waitForTarget((one) => one.url().endsWith("/documents/generated/" + draft!.id + "/edit"), { timeout: 10_000 });
      await (await tab.page())!.close();
      await page.bringToFront();
    },
    anew: async () => {
      await button("Make it anew for " + KOPI);
      await goesOut();
      expect(screen.asked).toContain("remake-batch-draft-action");
    },
    esign: async () => {
      await button("Finish in e-signing: " + KOPI);
      await quiet();
      expect(await rowSays(KOPI)).toMatch(/ In e-signing$/);
      const [envelope] = await envelopes();
      expect(envelope!.status).toBe("DRAFT");
      await link(KOPI, "Open in e-signing");
      await leads("/documents/esigning/new?envelope=" + envelope!.id);
    },
    emails: async () => {
      await type("ZZ Lim Wei", "zz.put.right@example.com");
      await button("Try again for " + KOPI);
      await goesOut();
      expect((await envelopes())[0]!.recipients.map(({ email }) => email)).toContain("zz.put.right@example.com");
    },
    drafts: async () => {
      await link(KOPI, "Open Generated documents");
      await leads("/documents/generated");
    },
    restart: async () => {
      await Promise.all([page.waitForNavigation({ timeout: 10_000 }), link(KOPI, "Make the documents again")]);
      const { pathname, searchParams } = new URL(page.url());
      expect([pathname, searchParams.get("companyId")]).toEqual(["/documents/generate", t.companies[0]!.id]);
      // The page as this address opens it, in the same tab: with the company, and nothing of the batch before.
      await screen.open({ canSend: true, initialCompanyId: t.companies[0]!.id });
      await has("Add at least one template to continue.");
      await has(KOPI);
      expect(await page.$(".sent-row")).toBeNull();
    },
    again: async () => {
      await button("Try again for " + KOPI);
      await goesOut();
    },
    leave: async () => {
      await button("Leave out " + HARBOUR);
      expect(await rowSays(HARBOUR)).toMatch(/Left out\. .* Left out$/);
      expect(await offered(HARBOUR)).toEqual([]);
    },
  };

  // Both companies stop there, once: what is wrong is over when something is pressed, unless pressing it is what puts it right.
  const bring = async (kind: StopKind) => {
    await start([t.papers], t.companies);
    await button("Next: signing");
    await has("2 envelopes go to 3 people by email.");
    const stopped = new Set<string>();
    if (kind === "unmade") screen.fail = (name) => name === "generate-batch-item-action";
    else if (kind === "unknown") screen.fail = (name) => name === "send-batch-company-action";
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
    await button("Send 2 envelopes");
    await button("Send");
    await has("Not everything was sent");
    await quiet();
    screen.fail = null;
    expect(await offered(KOPI)).toEqual(sendActions(kind).flatMap((action) => SAYS[action] ?? []));
    expect((await (await row(KOPI)).$$('input[type="email"]')).length > 0).toBe(sendActions(kind).includes("emails"));
  };

  // Opening a draft leaves the page as it is, so it goes with the next one. The other company is left out beside the first.
  const WAYS = KINDS.flatMap((kind) => sendActions(kind).filter((action) => action !== "open" && action !== "leave").map((action) => [kind, action] as const));
  it.each(WAYS)("%s: %s", async (kind, action) => {
    await bring(kind);
    await PRESS.leave();
    if (sendActions(kind).includes("open")) await PRESS.open();
    await PRESS[action]();
  }, 120_000);
});
