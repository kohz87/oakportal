import "./load-test-env";
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { atFromAddress } from "@/app/(staff)/documents/generate/_lib/at-from-address";
import { batchBackHref } from "@/app/(staff)/money/agreements/_lib/batch-back-href";
import { db } from "@/lib/db/client";
import { shortCompanyName } from "@/lib/labels/short-company-name";
import { chromePath } from "@/lib/pdf/chrome-path";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { getWizardDraft } from "@/server/generation/drafts/get-wizard-draft";
import { createTemplate } from "@/server/templates/create-template";
import { generateBrowserKit } from "./helpers/generate-browser-kit";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";

describe.skipIf(!existsSync(chromePath()))("How every document of a batch stands, in Chrome", () => {
  const kit = generateBrowserKit("generate-overview");
  const { now, failures, said, button, quiet, start, tick, wait } = kit;
  const line = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
  const make = async (name: string, content: object[]) => (await createTemplate(now.t.maker, { name, category: "CONTRACT", pageSize: "A4", contentJson: { type: "doc", content } } as never)).value;
  const secretary = () => make("ZZ UX TEST Resolution to appoint a corporate secretary of the company", [line("{{company.name}}"), { type: "oakSection", attrs: { ...newSectionAttrs("who", "Corporate secretary to be appointed", "required"), repeat: "contacts" }, content: [line("{{contact.name}} is appointed.")] }]);
  const contract = () => make("ZZ UX TEST Services letter", [line("Agreed with {{company.name}}"), { type: "oakSection", attrs: newSectionAttrs("cos", "Companies", "required"), content: [{ type: "oakAgreement", attrs: { prints: { part: "companies", lines: null } } }] }]);
  // Somebody who may also read agreements.
  const withMoney = async (more: [string, string][] = [["billing", "CREATE"]]) => {
    const role = await makeRole(now.t.ws.id, [["generation", "READ"], ["generation", "CREATE"], ["generation", "UPDATE"], ["templates", "READ"], ["companies", "READ"], ["contacts", "READ"], ["billing", "READ"], ["vault", "CREATE"], ["vault", "READ"], ...more] as never);
    const user = await makeUser({ name: "ZZ UX TEST Preparer with Money" });
    await makeMembership(user.id, now.t.ws.id, role.id);
    now.ctx = personCtx(user.id, now.t.ws.id, role.id);
  };
  // What another test left open is remembered in this browser.
  const untouched = async () => {
    await now.screen.open();
    await now.page.evaluate(() => localStorage.clear());
  };
  const stop = () => now.page.evaluate(() => document.querySelector<HTMLElement>(".gen-nav .gen-stop")?.innerText ?? null);
  const shownAt = () => now.page.evaluate(() => ({ company: document.querySelector<HTMLSelectElement>('select[aria-label="Company"]')?.value, tab: document.querySelector(".ov-cell.on")?.getAttribute("aria-label") }));

  it("a company nobody opened says in the bar what it waits for, the link goes to its list, and the line is gone on step 1 and once it is settled", async () => {
    const paper = await secretary();
    const [first, second] = [now.t.companies[0]!, now.t.companies[1]!];
    await start([now.t.letter, paper], [first, second]);
    expect(await stop()).toContain("Corporate secretary to be appointed");
    // Once in the bar, and in no loose line of the page.
    expect(await now.page.$$eval("p.form-error[role=alert]", (all) => all.length)).toBe(0);
    await button("Back");
    await button("Back");
    expect(await stop()).toBeNull();
    expect(await said()).not.toContain("Choose who to list");
    await button("Next: companies");
    await button("Next: fill in and edit");
    await quiet();
    for (const { id } of [first, second]) {
      await now.page.click(".gen-nav .gen-stop .live-link");
      await wait(600);
      const at = await shownAt();
      expect([at.company, at.tab]).toEqual([id, expect.stringContaining("corporate secretary")]);
      const focus = await now.page.evaluate(() => ({ list: document.activeElement?.closest("[data-live-list]") !== null, bottom: document.activeElement!.getBoundingClientRect().bottom, bar: document.querySelector(".gen-nav")!.getBoundingClientRect().top }));
      expect(focus.list).toBe(true);
      expect(focus.bottom).toBeLessThanOrEqual(focus.bar);
      await now.page.keyboard.press("Space");
      await quiet();
    }
    expect(await stop()).toBeNull();
    expect(failures).toEqual([]);
  }, 180_000);

  it("a refusal of the server stands in the bar until something changes, and never on another step", async () => {
    await start([now.t.letter]);
    now.screen.fail = (name) => name === "start-generation-batch-action";
    await button("Generate");
    await quiet();
    expect(await stop()).toContain("ZZ refused by the test.");
    await button("Back");
    expect(await said()).not.toContain("ZZ refused");
    await button("Next: fill in and edit");
    await quiet();
    expect(await stop()).toBeNull();
    await button("Generate");
    await quiet();
    expect(await stop()).toContain("ZZ refused by the test.");
    await kit.fill("return.date", "4 Jan 2027");
    await quiet();
    expect(await stop()).toBeNull();
  }, 180_000);

  it("what has no agreement is said at the choice of companies; starting one keeps the batch, and the way back opens the same document, looked at again", async () => {
    await withMoney();
    const paper = await contract();
    const [first, second] = [now.t.companies[0]!, now.t.companies[1]!];
    await now.screen.open();
    for (const { id } of [now.t.letter, paper]) await tick(id, "template");
    await button("Next: companies");
    for (const { id } of [first, second]) await tick(id, "company");
    await quiet();
    // Said once, with a press for each company.
    expect((await said()).match(/no service agreement yet/g)).toHaveLength(1);
    expect(await said()).toContain("2 companies have no service agreement yet. The ZZ UX TEST Services letter needs one.");
    expect(await now.page.$$eval(".check-names .btn", (all) => all.length)).toBe(2);
    await button("Next: fill in and edit");
    await quiet();
    if ((await now.page.$(".overview-fold[aria-expanded=false]")) !== null) await now.page.click(".overview-fold");
    await now.page.evaluate((name) => document.querySelector<HTMLElement>('.overview [aria-label*="Services letter"][aria-label*="' + name + '"]')!.click(), second.name);
    await quiet();
    await button("Start an agreement");
    await quiet();
    const went = await now.page.evaluate(() => (window as unknown as { went: string[] }).went.at(-1)!);
    const query = new URL("http://zz.test" + went).searchParams;
    expect([went.split("?")[0], query.get("companyId")]).toEqual(["/money/agreements/new", second.id]);
    const back = new URL("http://zz.test" + batchBackHref(query.get("back"))).searchParams;
    // The agreement is started there.
    const letter = await db.generatedDocument.create({ data: { workspaceId: now.t.ws.id, companyId: second.id, title: "ZZ UX TEST Agreement", content: "", placeholderData: {}, createdById: now.ctx.userId!, status: "DRAFT" } });
    await db.serviceAgreement.create({ data: { workspaceId: now.t.ws.id, generatedDocumentId: letter.id, primaryCompanyId: second.id, authorizedRepresentativeSnapshots: [], signerContactIds: [], agreementDate: new Date("2026-11-25"), status: "DRAFT", entities: { create: { companyId: second.id, nameSnapshot: second.name, uenSnapshot: "ZZ", displayOrder: 0 } } } });
    await now.screen.leave();
    await now.screen.open({ resume: await getWizardDraft(now.ctx, back.get("draft")!), initialAt: atFromAddress(back.get("at")) });
    await now.page.waitForSelector(".tpl-paper .ProseMirror");
    await quiet();
    const at = await shownAt();
    expect([at.company, at.tab]).toEqual([second.id, expect.stringContaining("Services letter")]);
    expect(at.tab).not.toContain("Cannot be made yet");
    // The other company still waits for its own.
    expect(await stop()).toContain(shortCompanyName(first.name) + " has no service agreement yet");
    expect(failures).toEqual([]);
  }, 180_000);

  it("a reading ahead that failed is said at the choice of companies, and tried again once its documents are to be shown", async () => {
    now.screen.fail = (name) => name === "open-setup-documents-action";
    await now.screen.open();
    await tick(now.t.letter.id, "template");
    await button("Next: companies");
    await tick(now.t.companies[0]!.id, "company");
    await quiet();
    expect(await said()).toContain("could not be checked. The next step tries again.");
    now.screen.fail = null;
    await button("Next: fill in and edit");
    await now.page.waitForSelector(".tpl-paper .ProseMirror", { timeout: 10_000 });
  }, 90_000);

  it("at 200% the bar says its line whole, nothing runs over sideways, and the cursor stays above the bar", async () => {
    const paper = await secretary();
    await now.page.setViewport({ width: 720, height: 600 });
    await untouched();
    await start([now.t.letter, paper], now.t.companies);
    const cut = await now.page.$$eval(".gen-nav :is(.gen-stop span,.floatbar-hint,.live-link)", (all) => all.filter((one) => one.scrollHeight > one.clientHeight + 1 && getComputedStyle(one).display !== "inline").length);
    expect(cut).toBe(0);
    expect(await now.page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    // It starts with the documents of one company in a window like this.
    expect(await now.page.$$eval(".ov-cell", (all) => all.length)).toBe(2);
    await now.page.click(".overview-fold");
    await wait();
    // A table or a list, whichever has the room, and one of the two only.
    expect(await now.page.$$eval(".overview :is(.ov-table,.ov-list)", (all) => all.filter((one) => one.getClientRects().length > 0).length)).toBe(1);
    await now.page.focus(".tpl-paper .ProseMirror");
    await now.page.keyboard.down("Control");
    await now.page.keyboard.press("End");
    await now.page.keyboard.up("Control");
    for (let i = 0; i < 25; i += 1) await now.page.keyboard.press("Enter");
    await now.page.keyboard.type("ZZ last line");
    await wait(300);
    const [cursor, bar] = await now.page.evaluate(() => [getSelection()!.getRangeAt(0).getBoundingClientRect().bottom, document.querySelector(".gen-nav")!.getBoundingClientRect().top]);
    expect(cursor!).toBeLessThanOrEqual(bar!);
    await now.page.click(".gen-nav .gen-stop .live-link");
    await wait(700);
    const focus = await now.page.evaluate(() => ({ list: document.activeElement?.closest("[data-live-list]") !== null, bottom: document.activeElement!.getBoundingClientRect().bottom, bar: document.querySelector(".gen-nav")!.getBoundingClientRect().top }));
    expect(focus.list).toBe(true);
    expect(focus.bottom).toBeLessThanOrEqual(focus.bar);
  }, 180_000);

  it("a look at a template says its version, and Add in it adds it", async () => {
    await now.screen.open();
    await button("Preview ZZ UX TEST Cover letter");
    expect(await said()).toMatch(/Version 1, published \d+ \w+ \d{4}/);
    await button("Add to the batch");
    expect(await now.page.$$eval(".selected-list li", (all) => all.length)).toBe(1);
    await button("Preview ZZ UX TEST Word notice");
    expect(await said()).toContain("This template is a Word file");
  }, 60_000);

  it("a Word template that cannot be used says why in its preview, and is not added from there", async () => {
    await db.documentTemplate.update({ where: { id: now.t.word.id }, data: { contentJson: { oakDoc: { ...(now.t.word.contentJson as { oakDoc: object }).oakDoc, storageKey: now.t.ws.id + "/templates/oakdoc/zz-none.docx" }, oakDocPartials: [] } } });
    await now.screen.open();
    const why = await now.page.$eval('button[aria-label="Add ZZ UX TEST Word notice"]', (el) => (el as HTMLButtonElement).disabled);
    expect(why).toBe(true);
    await button("Preview ZZ UX TEST Word notice");
    const dialog = await now.page.evaluate(() => {
      const box = [...document.querySelectorAll<HTMLElement>("dialog,[role=dialog]")].find((one) => one.innerText.includes("Add to the batch"))!;
      return { why: box.querySelector<HTMLElement>(".form-error")?.innerText ?? "", isOff: [...box.querySelectorAll("button")].find((one) => one.innerText.includes("Add to the batch"))!.disabled };
    });
    expect(dialog.why).not.toBe("");
    expect(dialog.isOff).toBe(true);
  }, 60_000);

  it("somebody who may not start an agreement reads who can, at both steps, and gets no button for it", async () => {
    await withMoney([]);
    const paper = await contract();
    await now.screen.open();
    await tick(paper.id, "template");
    await button("Next: companies");
    await tick(now.t.companies[0]!.id, "company");
    await quiet();
    for (const step of [2, 3]) {
      if (step === 3) await button("Next: fill in and edit");
      await quiet();
      expect(await said()).toContain("Somebody who may add agreements in Money can start one.");
      expect(await said()).not.toContain("Start an agreement");
    }
  }, 90_000);

  it("back at this window, a company without an agreement is read once more, however often the window is pressed", async () => {
    await withMoney();
    const paper = await contract();
    await start([now.t.letter, paper]);
    const reads = () => now.screen.asked.filter((name) => name.startsWith("open-setup")).length;
    const before = reads();
    await now.page.evaluate(() => [1, 2, 3].forEach(() => window.dispatchEvent(new Event("focus"))));
    await quiet();
    expect(reads()).toBe(before + 1);
  }, 90_000);

  it("Next stays under the pointer while the checks come in, with one company and with two, also in a low window", async () => {
    for (const viewport of [{ width: 1440, height: 900 }, { width: 720, height: 450 }]) {
      await now.page.setViewport(viewport);
      for (const count of [1, 2]) {
        await now.screen.open();
        await tick(now.t.letter.id, "template");
        await button("Next: companies");
        const y = () => now.page.$eval('.gen-nav button[aria-label="Next: fill in and edit"]', (el) => Math.round(el.getBoundingClientRect().bottom));
        const seen = [await y()];
        for (const { id } of now.t.companies.slice(0, count)) await tick(id, "company");
        for (let i = 0; i < 20; i += 1) {
          seen.push(await y());
          await wait(80);
        }
        expect([...new Set(seen)]).toHaveLength(1);
      }
    }
  }, 120_000);

  it("a big overview has its counts and the documents of the company on the screen alone, is one stop of Tab when open, and stays as it was left; the document is on the first screen", async () => {
    const more = [];
    for (let i = 1; i <= 5; i += 1) more.push(await now.t.company("ZZ UX TEST Company " + i + " Pte. Ltd."));
    await start([now.t.letter, now.t.consent], [...now.t.companies, ...more]);
    const look = () => now.page.evaluate(() => ({ cells: document.querySelectorAll(".ov-cell").length, stops: [...document.querySelectorAll<HTMLElement>(".ov-cell")].filter((one) => one.tabIndex === 0).length, line: document.querySelector<HTMLElement>(".overview-line")!.innerText.replace(/\s+/g, " "), top: document.querySelector(".tpl-paper")!.getBoundingClientRect().top + scrollY }));
    const folded = await look();
    expect(folded).toMatchObject({ cells: 2, stops: 1 });
    expect(folded.line).toContain("14 documents");
    expect(folded.top).toBeLessThan(700);
    await now.page.click(".overview-fold");
    await wait();
    expect(await look()).toMatchObject({ cells: 14, stops: 1 });
    // Its name is the heading's.
    expect(await now.page.$eval(".ov-table", (el) => document.getElementById(el.getAttribute("aria-labelledby")!)!.textContent)).toBe("All documents");
    await now.page.focus('.ov-cell[tabindex="0"], .ov-cell:not([tabindex])');
    await now.page.keyboard.press("ArrowDown");
    await now.page.keyboard.press("ArrowRight");
    const at = await now.page.evaluate(() => [...document.querySelectorAll(".ov-cell")].indexOf(document.activeElement!));
    expect(at).toBe(3);
    expect((await look()).stops).toBe(1);
    await button("Back");
    await button("Next: fill in and edit");
    await quiet();
    expect((await look()).cells).toBe(14);
  }, 180_000);

  it("Back and Next again does not jump once more to a place somebody asked for before", async () => {
    await untouched();
    await start([now.t.letter, now.t.resolution], now.t.companies);
    await now.page.click(".overview-fold");
    await now.page.evaluate(() => document.querySelectorAll<HTMLElement>(".ov-cell")[1]!.click());
    await quiet();
    await button("Back");
    await button("Next: fill in and edit");
    await quiet();
    const where = await now.page.evaluate(() => ({ y: scrollY, inside: document.activeElement?.closest(".fill-document") !== null }));
    expect(where).toEqual({ y: 0, inside: false });
  }, 120_000);

  it("an overview that would push the paper off the first screen starts with one company: from four companies on, and as a long list", async () => {
    const more = [await now.t.company("ZZ UX TEST Third Pte. Ltd."), await now.t.company("ZZ UX TEST Fourth Pte. Ltd.")];
    const look = () => now.page.evaluate(() => ({ cells: document.querySelectorAll(".ov-cell").length, top: document.querySelector(".tpl-paper")!.getBoundingClientRect().top + scrollY }));
    await untouched();
    await start([now.t.letter], [...now.t.companies, ...more]);
    const four = await look();
    expect(four.cells).toBe(1);
    expect(four.top).toBeLessThan(700);
    await now.page.setViewport({ width: 1000, height: 800 });
    await start([now.t.letter, now.t.consent, now.t.resolution, now.t.word], [now.t.companies[0]!, now.t.companies[1]!]);
    expect((await look()).cells).toBe(4);
    for (const [height, cells] of [[900, 2], [1400, 6]] as const) {
      await now.page.setViewport({ width: 1440, height });
      await start([now.t.letter, now.t.consent], [...now.t.companies, more[0]!]);
      const three = await look();
      expect(three.cells).toBe(cells);
      expect(three.top).toBeLessThan(height - 250);
    }
  }, 180_000);

  it("in a low window the bar is one row over the dock, says its reason in few words that are not cut, and leaves the paper more than half of the window", async () => {
    const paper = await secretary();
    for (const viewport of [{ width: 720, height: 450 }, { width: 640, height: 480 }, { width: 960, height: 540 }]) {
      await now.page.setViewport(viewport);
      await start([now.t.letter, paper], now.t.companies);
      // The dock of the app, which this page has not.
      await now.page.evaluate(() => document.body.insertAdjacentHTML("beforeend", '<nav class="side"><a class="dk on"><span>ZZ</span></a></nav>'));
      await now.page.evaluate(() => document.querySelector(".tpl-paper")!.scrollIntoView({ block: "start" }));
      await wait(300);
      const seen = await now.page.evaluate(() => {
        const at = (name: string) => document.querySelector<HTMLElement>(name)!.getBoundingClientRect();
        const bar = document.querySelector<HTMLElement>(".gen-nav")!;
        const buttons = [...bar.querySelectorAll<HTMLElement>(".btn")].map((one) => Math.round(one.getBoundingClientRect().top + one.offsetHeight / 2));
        const texts = [...bar.querySelectorAll<HTMLElement>(".gen-stop,.floatbar-hint")];
        const isLow = innerWidth <= 900;
        return { rows: new Set(buttons).size, said: texts.map((one) => one.innerText), cut: texts.some((one) => one.scrollWidth > one.clientWidth + 1 || one.scrollHeight > one.clientHeight + 1), over: texts.some((one) => one.getBoundingClientRect().right > at(".gen-nav .floatbar-end").left), foot: innerHeight - at(".gen-nav").bottom - (isLow ? parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--dock-h")) : 0), free: (at(".gen-nav").top - Math.max(0, at(".tpl-toolbar").bottom)) / innerHeight, wide: document.documentElement.scrollWidth <= innerWidth };
      });
      expect(seen.rows).toBe(1);
      expect(seen.said).toEqual([expect.stringMatching(/: Corporate secretary to be appointed and 1 more$/), expect.stringMatching(/^Documents: 4 to fill in$/)]);
      expect([seen.cut, seen.over, seen.wide]).toEqual([false, false, true]);
      // A part of a pixel is the scroll position, which is whole.
      expect(seen.foot).toBeLessThan(17);
      expect(seen.free).toBeGreaterThan(0.5);
    }
  }, 180_000);
});
