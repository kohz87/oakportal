import type { Page } from "puppeteer-core";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import type { GenerateScreen } from "../../helpers/open-generate-screen";

type Now = { page: Page; screen: GenerateScreen; ctx: Ctx };

// The hands and eyes of a test on Generate documents: now() names the page, the screen and the person of this moment.
export function signingScreenDriver(now: () => Now) {
  const wait = (ms = 60) => new Promise((done) => setTimeout(done, ms));
  // Until every question to the server has its answer, and the page asked nothing more for a while. On a busy machine one answer takes long.
  const quiet = async () => {
    let before = -1;
    while (before !== now().screen.asked.length || now().screen.waiting() > 0) {
      before = now().screen.asked.length;
      await wait(800);
    }
  };
  const said = async () => (await now().page.$eval("body", (el) => (el as HTMLElement).innerText)).replace(/\s+/g, " ");
  const has = (text: string) =>
    now().page.waitForFunction((words) => document.body.innerText.replace(/\s+/g, " ").includes(words), { timeout: 30_000 }, text).catch(async () => {
      throw new Error("Not on the page: " + text + ". It says: " + (await said()));
    });
  const button = async (name: string) => {
    await now().page.locator(`::-p-aria([name="${name}"][role="button"])`).click();
    await wait();
  };
  const buttons = () => now().page.$$eval("button", (all) => all.map((one) => one.getAttribute("aria-label") ?? one.textContent ?? ""));
  // Where the page sent the person.
  const went = () => now().page.evaluate(() => (window as unknown as { went: string[] }).went);
  const type = async (name: string, text: string) => {
    await now().page.click(`input[aria-label="Email of ${name}"]`, { count: 3 });
    await now().page.keyboard.press("Backspace");
    await now().page.keyboard.type(text);
    await wait();
  };
  // Choices as step 1 leaves them, kept by a saved draft, so that each test starts where it matters.
  const start = async (templates: { id: string }[], companies: { id: string }[], { canSend = true, masterValues = {} }: { canSend?: boolean; masterValues?: Record<string, string> } = {}) => {
    const { ctx, screen, page } = now();
    const state = { step: 1, steps: 2 as const, templateIds: templates.map(({ id }) => id), companyIds: companies.map(({ id }) => id), category: "All", query: "", masterValues, personAnswers: {}, companyAnswers: {}, sectionTicks: { batch: {}, companies: {} }, people: {}, own: {}, wording: {}, versions: {}, pickedContacts: {} };
    const draft = await db.generationWizardDraft.create({ data: { workspaceId: ctx.workspaceId, userId: ctx.userId!, title: "ZZ UX TEST", state } as never });
    await screen.open({ canSend, resume: { id: draft.id, state } });
    await button("Next: fill in and edit");
    await page.waitForSelector(".tpl-paper .ProseMirror");
    await quiet();
  };
  // Opens a document by its tab.
  const look = async (name: string) => {
    await now().page.$$eval('[role="tab"]', (all, wanted) => (all.find((one) => one.getAttribute("aria-label")!.startsWith(wanted)) as HTMLElement).click(), name);
    await wait(500);
  };
  const envelopes = () => db.esigningEnvelope.findMany({ where: { workspaceId: now().ctx.workspaceId }, include: { recipients: true, documents: true }, orderBy: { createdAt: "asc" } });
  return { wait, quiet, said, has, button, buttons, went, type, start, look, envelopes };
}
