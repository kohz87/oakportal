import { existsSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { checkLiveJson } from "@/lib/live-doc/check-live-json";
import { findLiveChangeProblem } from "@/lib/live-doc/find-live-change-problem";
import { toLivePerson } from "@/lib/live-doc/people/to-live-person";
import { chromePath } from "@/lib/pdf/chrome-path";
import type { Party } from "@/lib/templates/party/party-types";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { makeLiveExample } from "../helpers/make-live-example";
import { openLiveScreen, type LiveScreenProps } from "../helpers/open-live-screen";
import { questionReadWhole } from "./helpers/question-read-whole";

// The people of a made document on its screen, in a real Chrome: skipped when Chrome is not installed. No server and no network.
const LIST = "repeat.directors";
const line = (text: string): TiptapNode => ({ type: "paragraph", attrs: { textAlign: null }, content: [{ type: "text", text }] });
const row = (key: string, name: string, role = "Director") => ({ key, values: { "director.name": name, "director.role": role } });
const party = (key: string, name: string): Party => ({ key, name, roles: ["Director"] }) as Party;
const LIVE = makeLiveExample({ type: "doc", content: [
  { type: "oakSection", attrs: newSectionAttrs("open", "Opening", "on"), content: [line("ZZ opening")] },
  { type: "oakSection", attrs: { ...newSectionAttrs("sign", "Signatures", "on"), repeat: "directors" }, content: [line("I agree, {{director.name}}."), { type: "oakSignature", attrs: { role: "{{director.role}}", fields: ["signature", "name"] } }] },
] }, { [LIST]: [row("officer:a", "ZZ Tan"), row("officer:b", "ZZ Lim", "")] });
// A second section prints them too, so they have a card of their own, with handles.
const TWICE = makeLiveExample({ type: "doc", content: [
  { type: "oakSection", attrs: { ...newSectionAttrs("open", "Opening", "on"), repeat: "directors" }, content: [line("ZZ present: {{director.name}}")] },
  { type: "oakSection", attrs: { ...newSectionAttrs("sign", "Signatures", "on"), repeat: "directors" }, content: [line("I agree, {{director.name}}."), { type: "oakSignature", attrs: { role: "{{director.role}}", fields: ["signature", "name"] } }] },
] }, { [LIST]: [row("officer:a", "ZZ Tan"), row("officer:b", "ZZ Lim", "")] });
const ONG = [toLivePerson(row("officer:c", "ZZ Ong"), "company")];
const LISTS = { [LIST]: [party("officer:a", "ZZ Tan"), party("officer:b", "ZZ Lim"), party("officer:c", "ZZ Ong"), party("officer:d", "ZZ Gone")] };

describe.skipIf(!existsSync(chromePath()))("the people of a made document in Chrome", () => {
  let browser: Browser;
  let page: Page;
  let show: (props: LiveScreenProps) => Promise<void>;
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 1000 });
    show = await openLiveScreen(page);
  }, 60_000);
  afterAll(() => browser?.close());
  beforeEach(() => show({ live: LIVE, made: LIVE, source: null, lists: LISTS, picks: { "officer:c": ONG } }));

  const settle = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done, 40))));
  const paper = () => page.$eval(".tpl-paper", (el) => (el as HTMLElement).innerText.replace(/\s+/g, " "));
  const side = () => page.$eval(".live-people", (el) => (el.closest(".card") as HTMLElement).innerText);
  const tick = async (name: string) => {
    await page.locator(`.live-people ::-p-text(${name})`).click();
    await settle();
  };
  const ticked = () => page.$$eval(".live-people input[type=checkbox]", (all) => all.map((one) => (one as HTMLInputElement).checked));

  it("lists who signs, each with a signature block of their own that shows their name and what they sign as", async () => {
    expect(await side()).toMatch(/Signatures\s+2 of 4 sign/);
    expect(await ticked()).toEqual([true, true, false, false]);
    const blocks = await page.$$eval(".tpl-paper .tpl-sign", (all) => all.map((one) => (one as HTMLElement).innerText.split("\n").filter((one) => one.trim() !== "")));
    expect(blocks[0]).toEqual(["_".repeat(30), "ZZ Tan", "Director"]);
    expect(blocks[1]!.slice(0, 2)).toEqual(["_".repeat(30), "ZZ Lim"]);
    expect(await page.$$(".tpl-paper .tpl-sign .oak-field-blank")).toHaveLength(1);
  });

  it("asks whether two entries of one name are one person, reads the company's people again after a yes, and keeps what was typed", async () => {
    const question = { keys: ["officer:a", "shareholder:s"] as [string, string], name: "ZZ Tan", text: "The name ZZ Tan is here twice: Director, ID ending 567D; Shareholder, no ID number.", isCompany: false, hasContact: true, mergeOnly: false };
    const other = { ...question, keys: ["officer:x", "shareholder:x"] as [string, string], name: "ZZ Nobody here", text: "ZZ Nobody here is here twice." };
    await show({ live: LIVE, made: LIVE, source: null, lists: LISTS, companyId: "c", same: { questions: [question, other], joined: [], mayJoin: true, mayMakeContact: true, mayReadContacts: true } });
    await page.waitForSelector(".same-person button");
    expect(await page.$$eval(".same-person b", (all) => all.map((one) => one.textContent))).toEqual([question.text + " Same person?"]);
    const before = page.viewport()!;
    for (const width of [1440, 1920, 720, 390]) {
      await page.setViewport({ width, height: 1000 });
      if (width < 1000) await page.$$eval("[role=radio], .live-view button", (all) => (all.find((one) => one.textContent === "People and sections") as HTMLElement | undefined)?.click());
      await new Promise((done) => setTimeout(done, 300));
      expect([width, await questionReadWhole(page)]).toEqual([width, []]);
    }
    await page.setViewport(before);
    await page.click(".tpl-paper .ProseMirror p");
    await page.keyboard.type("ZZ typed ");
    await page.click(".same-person button");
    await page.waitForFunction(() => document.querySelector(".same-person")?.textContent?.includes("are one now."));
    const seen = await page.evaluate(() => { const { asked, went } = window as unknown as { asked: unknown[]; went: string[] }; return { asked, went }; });
    expect(seen).toEqual({ asked: [["officer:a", "shareholder:s"]], went: ["refresh"] });
    expect(await paper()).toContain("ZZ typed");
  });

  it("a ticked person gets a copy, an unticked one takes theirs along and brings it back as it was, and what is saved can be accepted", async () => {
    await tick("ZZ Ong");
    expect(await paper()).toContain("I agree, ZZ Ong.");
    await page.evaluate(() => {
      const own = [...document.querySelectorAll(".tpl-paper p")].find((one) => one.textContent?.includes("ZZ Tan"))!;
      (own.closest(".ProseMirror") as HTMLElement).focus();
      getSelection()!.setPosition(own.firstChild!, 7);
    });
    await settle();
    await page.keyboard.type(" ZZ typed");
    await tick("ZZ Tan");
    expect(await paper()).not.toContain("ZZ typed");
    expect(await ticked()).toEqual([false, true, true, false]);
    await tick("ZZ Tan");
    expect(await paper()).toContain("I agree ZZ typed, ZZ Tan.");
    await page.locator('::-p-aria([name="Save"][role="button"])').click();
    await page.waitForFunction(() => document.querySelector(".tpl-status")?.textContent?.startsWith("Saved as version"));
    const { doc, state } = JSON.parse(await page.evaluate(() => (window as unknown as { saves: { json: string }[] }).saves.at(-1)!.json));
    expect(findLiveChangeProblem(LIVE, checkLiveJson({ contentJson: doc, liveState: state }), { [LIST]: ONG })).toBeNull();
  });

  it("is put in another order by dragging, the arrow keys or the menu; words and signature blocks go along, one Undo takes it back, and whoever is off comes back to their place", async () => {
    await show({ live: TWICE, made: TWICE, source: null, lists: LISTS });
    const names = () => page.$$eval(".tpl-paper .tpl-sign", (all) => all.map((one) => (one as HTMLElement).innerText.split("\n").filter((one) => one.trim() !== "")[1]));
    const listed = () => page.$$eval(".live-people [data-person] .tpill-label", (all) => all.map((one) => (one as HTMLElement).innerText));
    expect(await listed()).toEqual(["ZZ Tan", "ZZ Lim", "ZZ Ong", "ZZ Gone"]);
    const grip = async (key: string) => (await (await page.$('[data-grip="' + key + '"]'))!.boundingBox())!;
    const [from, to] = [await grip("officer:b"), await grip("officer:a")];
    await page.mouse.move(from.x + 8, from.y + 8);
    await page.mouse.down();
    await page.mouse.move(to.x + 8, to.y - 4, { steps: 6 });
    await page.mouse.up();
    await settle();
    expect(await names()).toEqual(["ZZ Lim", "ZZ Tan"]);
    expect(await listed()).toEqual(["ZZ Lim", "ZZ Tan", "ZZ Ong", "ZZ Gone"]);
    expect((await paper()).indexOf("I agree, ZZ Lim.")).toBeLessThan((await paper()).indexOf("I agree, ZZ Tan."));
    await page.focus('[data-grip="officer:b"]');
    await page.keyboard.press("ArrowDown");
    await settle();
    expect(await names()).toEqual(["ZZ Tan", "ZZ Lim"]);
    expect(await page.$eval(".live-people [role=status]", (el) => el.textContent)).toBe("ZZ Lim is now 2 of 4.");
    expect(await page.evaluate(() => (document.activeElement as HTMLElement).dataset.grip)).toBe("officer:b");
    await page.click('[aria-label="More for ZZ Lim"]');
    await page.locator('.live-people .pop button ::-p-text(Move up)').click();
    await settle();
    expect(await names()).toEqual(["ZZ Lim", "ZZ Tan"]);
    await tick("ZZ Lim");
    expect(await names()).toEqual(["ZZ Tan"]);
    expect(await listed()).toEqual(["ZZ Lim", "ZZ Tan", "ZZ Ong", "ZZ Gone"]);
    await tick("ZZ Lim");
    expect(await names()).toEqual(["ZZ Lim", "ZZ Tan"]);
    await page.locator('::-p-aria([name="Save"][role="button"])').click();
    await page.waitForFunction(() => document.querySelector(".tpl-status")?.textContent?.startsWith("Saved as version"));
    const { doc, state } = JSON.parse(await page.evaluate(() => (window as unknown as { saves: { json: string }[] }).saves.at(-1)!.json));
    expect(findLiveChangeProblem(TWICE, checkLiveJson({ contentJson: doc, liveState: state }))).toBeNull();
    for (let i = 0; i < 3; i += 1) await page.locator('::-p-aria([name="Undo"][role="button"])').click();
    await settle();
    expect(await names()).toEqual(["ZZ Tan", "ZZ Lim"]);
  });

  it("somebody who left meanwhile is refused with the reason, and nothing changes", async () => {
    const before = await paper();
    await tick("ZZ Gone");
    expect(await page.$eval("body", (el) => el.innerText)).toContain("ZZ has left.");
    expect(await paper()).toBe(before);
    expect(await ticked()).toEqual([true, true, false, false]);
  });

  it("a click on a signature block changes what its person signs as, there only", async () => {
    await (await page.$$(".tpl-paper .tpl-sign"))[1]!.click();
    await page.waitForSelector(".live-pop");
    expect(await page.$eval(".live-pop", (el) => (el as HTMLElement).innerText)).not.toContain("Only here, as my own text");
    await page.keyboard.type("Chairman");
    await page.keyboard.press("Enter");
    await settle();
    const roles = await page.$$eval(".tpl-paper .tpl-sign", (all) => all.map((one) => (one as HTMLElement).innerText.split("\n").at(-1)));
    expect(roles).toEqual(["Director", "Chairman"]);
    expect(await page.$(".tpl-paper .oak-field-blank")).toBeNull();
  });

  it("a missing appointment date is filled in with a date box and its Today button", async () => {
    const template: TiptapNode = { type: "doc", content: [{ type: "oakSection", attrs: { ...newSectionAttrs("sign", "Signatures", "on"), repeat: "directors" }, content: [line("{{director.name}}, appointed {{director.appointmentDate}}.")] }] };
    const undated = { ...row("officer:a", "ZZ Tan"), values: { ...row("officer:a", "ZZ Tan").values, "director.appointmentDate": "" } };
    const live = makeLiveExample(template, { [LIST]: [undated] });
    await show({ live, made: live, source: null, lists: LISTS });
    await page.click(".tpl-paper .oak-field-blank");
    await page.waitForSelector(".live-pop");
    expect(await page.$eval(".live-pop", (el) => (el as HTMLElement).innerText)).toContain("Fill it in");
    await page.locator(".live-pop button ::-p-text(Today)").click();
    await settle();
    await page.locator(".live-pop button ::-p-text(Fill it in)").click();
    await settle();
    expect(await paper()).toMatch(/ZZ Tan, appointed \d{1,2} [A-Z][a-z]{2} \d{4}\./);
  });

  it("another name asks whether it is the same person: a corrected spelling keeps the ID number, somebody else has none", async () => {
    const numbered = (key: string, name: string) => ({ ...row(key, name), idKey: key, values: { ...row(key, name).values, "director.identificationNumber": "S••••567D" } });
    const template: TiptapNode = { type: "doc", content: [{ type: "oakSection", attrs: { ...newSectionAttrs("sign", "Signatures", "on"), repeat: "directors" }, content: [line("I, {{director.name}}, ID {{director.identificationNumber}}."), { type: "oakSignature", attrs: { role: "Director", fields: ["signature", "name"] } }] }] };
    const live = makeLiveExample(template, { [LIST]: [numbered("officer:a", "ZZ Tan")] });
    const rename = async (name: string, answer: string | null) => {
      await show({ live, made: live, source: null, lists: LISTS });
      await page.locator(".tpl-paper .oak-field ::-p-text(ZZ Tan)").click();
      await page.waitForSelector(".live-pop input");
      await page.$eval(".live-pop input", (el) => (el as HTMLInputElement).select());
      await page.keyboard.type(name);
      await page.keyboard.press("Enter");
      await settle();
      if (answer === null) return expect(await page.$(".live-pop")).toBeNull();
      const asked = await page.$eval(".live-pop", (el) => (el as HTMLElement).innerText);
      expect(asked).toContain("Same person?");
      expect(asked).toContain("“ZZ Tan” becomes “" + name + "”.");
      // Nothing changes until it is answered.
      expect(await paper()).toContain("I, ZZ Tan, ID S••••567D.");
      await page.locator(`.live-pop button ::-p-text(${answer})`).click();
      await settle();
    };
    await rename("zz tan", null);
    expect(await paper()).toContain("I, zz tan, ID S••••567D.");
    await rename("ZZ Tann", "Same person, name corrected");
    expect(await paper()).toContain("I, ZZ Tann, ID S••••567D.");
    await rename("ZZ Ong", "Another person");
    expect(await paper()).toContain("I, ZZ Ong");
    expect(await paper()).not.toContain("••••");
    expect(await page.$$(".tpl-paper .oak-field-blank")).toHaveLength(1);
  });
});