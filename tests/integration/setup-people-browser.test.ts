// @vitest-environment node
import "./load-test-env";
import { existsSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { chromePath } from "@/lib/pdf/chrome-path";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { createTemplate } from "@/server/templates/create-template";
import { generateBrowserKit } from "./helpers/generate-browser-kit";

vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => new TextEncoder().encode("%PDF-1.4 ZZ UX TEST") }));

const line = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
const [TAN, LIM, ONG, NEW] = ["ZZ Tan Siti", "ZZ Lim Wei", "ZZ Ong Mei", "ZZ New Joiner"];

// The list of people beside a document that is not made yet, in a real Chrome: skipped when Chrome is not installed.
describe.skipIf(!existsSync(chromePath()))("the people of a document before it is made, on the page", () => {
  const kit = generateBrowserKit("setup-people-browser");
  const { now, failures, wait, quiet, start, create, made } = kit;
  let [page, t] = [now.page, now.t];
  beforeEach(() => void ([page, t] = [now.page, now.t]));

  const template = async () => (await createTemplate(t.maker, { name: "ZZ UX TEST Moved", category: "RESOLUTION", pageSize: "A4", contentJson: { type: "doc", content: [
    { type: "oakSection", attrs: newSectionAttrs("open", "Opening", "on"), content: [line("{{company.name}}")] },
    { type: "oakSection", attrs: { ...newSectionAttrs("sign", "Signatures", "required"), repeat: "directors" }, content: [line("Agreed by {{director.name}}, {{director.role}}.")] },
  ] } })).value;
  const rows = () => page.$$eval(".live-people [data-person]", (all) => all.map((one) => [one.querySelector<HTMLElement>(".tpill-label")!.innerText, one.querySelector<HTMLInputElement>("input")!.checked]));
  const menu = async (name: string, words: string) => {
    await page.click('[aria-label="More for ' + name + '"]');
    await wait();
    await page.locator(".live-people .pop button ::-p-text(" + words + ")").click();
    await quiet();
  };
  const tick = async (name: string) => {
    await page.locator(".live-people ::-p-text(" + name + ")").click();
    await quiet();
  };
  // On a phone the paper and what stands beside it take turns.
  const showSide = async () => {
    await page.locator(".live-view ::-p-text(People and sections)").click();
    await wait(200);
  };
  // Leaves the page once the draft is saved, and opens it again.
  const reopen = async () => {
    await wait(3000);
    const [draft] = await db.generationWizardDraft.findMany({ where: { workspaceId: t.ws.id } });
    await now.screen.resume(draft!.id);
    await quiet();
  };
  const printed = async () => [...(await made())[0]!.content.matchAll(/Agreed by (ZZ [A-Za-z ]+),/g)].map(([, name]) => name);

  it("whoever is switched off has their place still when the draft is opened again, and comes back in it", async () => {
    await start([await template()]);
    await menu(ONG, "Move up");
    const before = (await rows()).map(([name]) => name);
    await tick(before[1] as string);
    const off = before.map((name, at) => [name, at !== 1]);
    expect(await rows()).toEqual(off);
    await reopen();
    expect(await rows()).toEqual(off);
    await tick(before[1] as string);
    await create();
    expect(await printed()).toEqual(before);
    expect(failures).toEqual([]);
  }, 170_000);

  it("a list that was only put in another order has whoever joins the company later, on and last, and says so", async () => {
    await start([await template()]);
    await menu(ONG, "Move up");
    await menu(ONG, "Move up");
    const before = (await rows()).map(([name]) => name);
    expect(before[0]).toBe(ONG);
    expect([...before].sort()).toEqual([LIM, ONG, TAN]);
    await db.companyOfficer.create({ data: { workspaceId: t.ws.id, companyId: t.companies[0]!.id, role: "DIRECTOR", name: NEW } });
    await reopen();
    expect(await rows()).toEqual([...before, NEW].map((name) => [name, true]));
    expect(await page.$eval(".live-people", (el) => (el as HTMLElement).innerText)).toContain(NEW + " joined after the order was set, so is last.");
    await create();
    expect(await printed()).toEqual([...before, NEW]);
  }, 170_000);

  // GF6 and GF7 beside GF1: a numbered heading with words for each person, and a field somebody made in them.
  it("take what was answered about them along: moved, off and on, from the contacts, and in a draft that is opened again, under a heading that prints once", async () => {
    await db.contact.create({ data: { workspaceId: t.ws.id, fullName: "ZZ Outside Person", contactType: "INDIVIDUAL" } });
    const { value } = await createTemplate(t.maker, { name: "ZZ UX TEST Shares", category: "RESOLUTION", pageSize: "A4", contentJson: { type: "doc", attrs: { fields: [{ key: "item.zz_part", label: "Shares lent", type: "text" }] }, content: [
      { type: "oakSection", attrs: { ...newSectionAttrs("head", "ZZ LOANS", "on"), numbered: true }, content: [line("ZZ LOANS")] },
      { type: "oakSection", attrs: { ...newSectionAttrs("body", "ZZ Loan", "on"), repeat: "directors", partOf: "head" }, content: [line("Lent by {{director.name}}: {{item.zz_part}}.")] },
    ] } });
    await start([value]);
    const say = async (name: string, words: string) => {
      const box = await page.evaluateHandle((who) => [...document.querySelectorAll<HTMLElement>(".live-people [data-person]")].find((one) => one.textContent!.includes(who))!.querySelector<HTMLInputElement>("input:not([type=checkbox]):not([type=hidden])")!, name);
      await box.click({ count: 3 });
      await page.keyboard.type(words);
      await page.keyboard.press("Tab");
      await quiet();
    };
    const shown = async () => [...(await kit.paper()).matchAll(/Lent by (ZZ [A-Za-z ]+): ([^.]+)\./g)].map(([, name, words]) => name + "=" + words);
    for (const [name, words] of [[TAN, "one"], [LIM, "two"], [ONG, "three"]] as const) await say(name!, words);
    const of = Object.fromEntries([[TAN, "one"], [LIM, "two"], [ONG, "three"]]);
    const all = async () => (await rows()).filter(([, on]) => on).map(([name]) => name + "=" + (of[name as string] ?? "Shares lent"));
    expect(await shown()).toEqual(await all());
    await menu(ONG!, "Move up");
    await tick(LIM!);
    expect(await shown()).toEqual(await all());
    await kit.button("Add person");
    await page.keyboard.type("Outside");
    await page.locator("::-p-aria([name='Add to Directors from the contacts']) ::-p-text(ZZ Outside Person)").click();
    await quiet();
    expect((await shown()).at(-1)).toBe("ZZ Outside Person=Shares lent");
    // Once it is said that it is not answered yet, in orange on the paper and beside it.
    expect(await page.$$(".tpl-paper .oak-field-blank")).toHaveLength(1);
    of["ZZ Outside Person"] = "four";
    await say("ZZ Outside Person", "four");
    await menu("ZZ Outside Person", "Move up");
    await tick(LIM!);
    const last = await shown();
    expect(last).toHaveLength(4);
    expect(last).toEqual(await all());
    await reopen();
    expect(await shown()).toEqual(last);
    expect((await kit.paper()).split("ZZ LOANS").length - 1).toBe(1);
    expect(await page.$$(".secs .secs-item")).toHaveLength(1);
    await create();
    const content = (await made())[0]!.content.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    expect(content.split("ZZ LOANS").length - 1).toBe(1);
    expect([...content.matchAll(/Lent by (ZZ [A-Za-z ]+?) ?: ([a-z]+) ?\./g)].map(([, name, words]) => name + "=" + words)).toEqual(last);
    expect(failures).toEqual([]);
  }, 170_000);

  it("stand under their section on its lines: switch, name and menu, on a wide screen, a laptop and a phone", async () => {
    // No handle: the menu moves a person. A company with one director has a list of one, without a menu.
    for (const company of t.companies) {
      await start([await template()], [company]);
      for (const width of [1920, 1440, 390]) {
        await page.setViewport({ width, height: 1000 });
        await wait(300);
        if (width === 390) await showSide();
        const lines = await page.evaluate(() => {
          const left = (row: Element, inside: string) => { const box = row.querySelector(inside)?.getBoundingClientRect(); return box && box.width > 0 ? Math.round(box.left * 10) / 10 : null; };
          const of = (row: Element, name: string) => ({ handle: left(row, ".secs-grip"), switch: left(row, ".tpill-track"), name: left(row, name), menu: left(row, "[aria-haspopup]") });
          const person = document.querySelector(".live-person-row")!;
          const section = [...document.querySelectorAll(".secs .secs-row")].find((row) => row.querySelector(".tpill-track"))!;
          return { person: of(person, ".tpill-label"), section: of(section, ".secs-pick b"), wide: document.documentElement.scrollWidth - innerWidth };
        });
        expect(lines.section.switch).toBeGreaterThan(0);
        expect(lines.section.handle === null).toBe(width === 390);
        const alone = company === t.companies[1];
        expect(lines.person).toEqual({ ...lines.section, handle: null, ...(alone ? { menu: null } : {}) });
        expect(lines.wide).toBeLessThanOrEqual(0);
        if (process.env.ZZ_SHOTS) await page.screenshot({ path: process.env.ZZ_SHOTS + (alone ? "/lines-one-" : "/lines-") + width + ".png" });
      }
      await page.setViewport({ width: 1440, height: 1000 });
    }
  }, 170_000);
});
