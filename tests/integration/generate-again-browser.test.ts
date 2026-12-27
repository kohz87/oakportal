import "./load-test-env";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BEFORE_LOG_OUT } from "@/components/ui/before-log-out";
import { db } from "@/lib/db/client";
import { chromePath } from "@/lib/pdf/chrome-path";
import { getWizardDraft } from "@/server/generation/drafts/get-wizard-draft";
import { generateBrowserKit } from "./helpers/generate-browser-kit";

vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => new TextEncoder().encode("%PDF-1.4 ZZ UX TEST") }));

// The router keeps a page that was left as it was read when it was opened. Regression: Back and Forward showed a draft without its saved words, and the next key told one window that another had changed it.
describe.skipIf(!existsSync(chromePath()))("a draft of Generate documents come back to, in Chrome", () => {
  const kit = generateBrowserKit("generate-again");
  const { now, failures, openPage, wait, paper, said, button, fill, write, start } = kit;
  let [page, screen, t] = [now.page, now.screen, now.t];
  beforeEach(() => void ([page, screen, t] = [now.page, now.screen, now.t]));
  const drafts = () => db.generationWizardDraft.findMany({ where: { workspaceId: t.ws.id } });
  const stored = async () => JSON.stringify((await drafts()).map((one) => one.state));
  const opened = async (on = page) => {
    await on.waitForSelector(".tpl-paper .ProseMirror");
    await wait(1200);
  };
  const resumed = async () => {
    await start([t.letter]);
    await wait(2500);
    const { id } = (await drafts())[0]!;
    await screen.resume(id);
    await opened();
    return id;
  };
  // What is on the page is the newest, and goes on being saved in the one draft.
  const goesOn = async (words: string) => {
    expect(await paper()).toContain(words);
    await write(words, " AND ON");
    await wait(2500);
    expect(await said()).not.toContain("another window");
    expect(await stored()).toContain(words + " AND ON");
    expect(await drafts()).toHaveLength(1);
    expect(failures).toEqual([]);
  };

  it("one opened from the list shows its newest saved words after Back and Forward", async () => {
    await resumed();
    await write("Please sign the enclosed papers", " ZZ SAVED");
    await wait(2500);
    expect(await stored()).toContain("ZZ SAVED");
    await screen.leave();
    await screen.again();
    await opened();
    await goesOn("ZZ SAVED");
  }, 90_000);

  it("one that was begun on this page does too, though the page was opened empty", async () => {
    await start([t.letter]);
    await write("Please sign the enclosed papers", " ZZ BEGUN");
    await wait(2500);
    await screen.leave();
    await screen.again();
    await opened();
    await goesOn("ZZ BEGUN");
  }, 90_000);

  it("words that were being saved as the page was left are waited for: by Forward, and by the list when it was quicker", async () => {
    const id = await resumed();
    await write("Please sign the enclosed papers", " ZZ LAST");
    await screen.leave();
    await screen.again();
    await opened();
    expect(await paper()).toContain("ZZ LAST");
    await write("ZZ LAST", " WORDS");
    const before = await getWizardDraft(now.ctx, id);
    await screen.leave();
    await screen.again({ asked: randomUUID(), resume: before });
    await opened();
    await goesOn("ZZ LAST WORDS");
  }, 90_000);

  it("a window that is behind and has nothing typed in it loads the newer one without a word", async () => {
    const id = await resumed();
    const other = await openPage();
    await other.screen.resume(id);
    await opened(other.page);
    await page.bringToFront();
    await fill("meeting.date", "2027-01-15");
    await wait(2500);
    await other.page.bringToFront();
    // A step is saved at once, and is no change of the words.
    // The page itself is loaded again: the address alone changes with the step too, which is no load.
    const loaded = new Promise((done) => other.page.once("load", done));
    await other.page.locator("::-p-aria([name='Back'][role='button'])").click();
    await loaded;
    // The page is read again, as a reload does it.
    await other.screen.resume(id);
    await opened(other.page);
    const theirs = await other.page.$eval("body", (el) => (el as HTMLElement).innerText);
    expect(theirs).toContain("15 Jan 2027");
    expect(theirs).not.toContain("another window");
    await other.page.close();
    expect(await stored()).toContain("2027-01-15");
    expect(failures).toEqual([]);
  }, 90_000);

  // Regression: the record's values were read at another time, which counted as a change: a window that only opened a draft saved it, and the one being typed in was told it was behind.
  it("one with words of its own that is only opened, also in another window, is not saved again", async () => {
    const id = await resumed();
    await write("Please sign the enclosed papers", " ZZ MINE");
    await wait(2500);
    const at = (await drafts())[0]!.updatedAt;
    const other = await openPage();
    await other.screen.resume(id);
    await opened(other.page);
    await wait(3000);
    expect((await drafts())[0]!.updatedAt).toEqual(at);
    await other.page.close();
    await page.bringToFront();
    await goesOn("ZZ MINE");
  }, 90_000);

  // Regression: the page learns of typed words a moment later, and Log out in that moment lost them without asking.
  it("Log out asks from the first letter typed, and not once it is saved", async () => {
    await resumed();
    const goesOut = () => page.evaluate((name) => window.dispatchEvent(new CustomEvent(name, { cancelable: true, detail: { go() {} } })), BEFORE_LOG_OUT);
    expect(await goesOut()).toBe(true);
    await write("Please sign the enclosed papers", " Z");
    expect(await goesOut()).toBe(false);
    await wait(200);
    expect(await said()).toContain("Leave without saving?");
    await button("Keep editing");
    await wait(2500);
    expect(await goesOut()).toBe(true);
    expect(failures).toEqual([]);
  }, 90_000);
});
