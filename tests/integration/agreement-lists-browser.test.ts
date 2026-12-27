import { existsSync } from "node:fs";
import JSZip from "jszip";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { buildDocx } from "@/lib/docx/build-docx";
import { blankKeys } from "@/lib/live-doc/blank-keys";
import { checkLiveJson } from "@/lib/live-doc/check-live-json";
import { findLiveChangeProblem } from "@/lib/live-doc/find-live-change-problem";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { toLivePerson } from "@/lib/live-doc/people/to-live-person";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { chromePath } from "@/lib/pdf/chrome-path";
import { convertOakDoc } from "@/lib/templates/oak-doc/to-tiptap/convert-oak-doc";
import type { Party } from "@/lib/templates/party/party-types";
import { templatePageCss } from "@/lib/templates/template-page-css";
import { newPersonRow } from "@/server/generation/people/new-person-row";
import { makeLiveExample } from "../helpers/make-live-example";
import { openLiveScreen, type LiveScreenProps } from "../helpers/open-live-screen";
import { wordSample } from "../helpers/word-sample";

// Who signs an agreement and its representatives on the document's own screen, in a real Chrome: skipped when Chrome is not installed. No server and no network.
const SIGNERS = "repeat.signers";
const REPS = "repeat.authorisedRepresentatives";
const row = (head: string, key: string, name: string, email = "", role = "Director") => ({ key, values: { ...newPersonRow(head, key).values, [head + ".name"]: name, [head + ".role"]: role, [head + ".email"]: email } });

// A letter with a table of representatives, whose head and rows are one table in Word.
async function letter(): Promise<LiveDocument> {
  const W = wordSample();
  const line = (side: string) => "<w:" + side + ' w:val="single" w:sz="4"/>';
  const table = W.table([
    W.row([W.text("ZZ Name"), W.text("ZZ Position"), W.text("ZZ Email / Mobile")], "<w:tblHeader/>"),
    W.repeat(REPS, W.row([W.p(W.field("authorisedRepresentative.name")), W.p(W.field("authorisedRepresentative.role")), W.p(W.field("authorisedRepresentative.email") + W.field("authorisedRepresentative.phoneAfterEmail"))])),
  ]).replace(line("top").replace(' w:sz="4"', ""), ["top", "left", "bottom", "right", "insideH", "insideV"].map(line).join(""));
  const body = [W.text("ZZ Opening"), table, W.text("ZZ After"), W.repeat(SIGNERS, W.p(W.run("ZZ signed by ") + W.field("signer.name") + W.run(", ") + W.field("signer.role")))].join("");
  let id = 0;
  const { doc } = await convertOakDoc(await W.file(body), () => "s" + ++id);
  return makeLiveExample(doc, { [SIGNERS]: [row("signer", "officer:a", "ZZ Tan", "zz.tan@example.com"), row("signer", "officer:b", "ZZ Lim")], [REPS]: [row("authorisedRepresentative", "officer:a", "ZZ Tan", "zz.tan@example.com"), row("authorisedRepresentative", "officer:b", "ZZ Lim")] });
}
const party = (key: string, name: string, record?: string): Party => ({ key, name, roles: ["Director"], sources: ["officers"], corporate: false, ...(record ? { records: [record] } : {}) });

describe.skipIf(!existsSync(chromePath()))("the two lists of an agreement in Chrome", () => {
  let browser: Browser;
  let page: Page;
  let live: LiveDocument;
  let show: (props: LiveScreenProps) => Promise<void>;
  beforeAll(async () => {
    live = await letter();
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 1000 });
    show = await openLiveScreen(page);
  }, 60_000);
  afterAll(() => browser?.close());
  const BLANK = [toLivePerson(newPersonRow("authorisedRepresentative", "new:"))];
  beforeEach(() => show({ live, made: live, source: null, everyone: [party("contact:t", "ZZ Tan", "officer:a"), party("officer:c", "ZZ Ong")], picks: { "new:": BLANK } }));

  const settle = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done, 60))));
  const paper = () => page.$eval(".tpl-paper", (el) => (el as HTMLElement).innerText.replace(/\s+/g, " "));
  const cards = () => page.$$eval(".live-people", (all) => all.map((one) => { const card = one.closest(".card") as HTMLElement; return [card.querySelector("h2, h3")!.textContent, [...one.querySelectorAll<HTMLElement>("[data-person] .tpill-label")].map((name) => name.innerText)]; }));
  const card = async () => (await page.$$(".live-people"))[(await cards()).findIndex(([title]) => title === "Authorised representatives")]!;

  it("are two cards, and somebody new is typed into one alone, with a phone number where the orange mark asks for one", async () => {
    expect((await cards()).sort()).toEqual([["Authorised representatives", ["ZZ Tan", "ZZ Lim"]], ["Signs for the client", ["ZZ Tan", "ZZ Lim"]]]);
    // ZZ Lim has neither an email nor a phone number.
    expect(await page.$$(".tpl-paper .oak-field-blank")).toHaveLength(1);
    // Either of the two boxes fills it.
    expect(await (await card()).$$(".mark-open")).toHaveLength(2);
    await (await (await card()).waitForSelector("::-p-text(Add person)"))!.click();
    await settle();
    // Whoever is in the list by their post is not offered again as a contact.
    expect(await (await card()).$$eval(".party-list li", (all) => all.map((one) => one.textContent))).toEqual(["ZZ OngDirector"]);
    await (await (await card()).$('[aria-label="Name of somebody new"]'))!.type("ZZ Newcomer");
    await page.keyboard.press("Enter");
    await settle();
    expect((await cards()).sort()).toEqual([["Authorised representatives", ["ZZ Tan", "ZZ Lim", "ZZ Newcomer"]], ["Signs for the client", ["ZZ Tan", "ZZ Lim"]]]);
    const fill = async (label: string, words: string) => {
      const box = await (await card()).evaluateHandle((el, wanted) => [...el.querySelectorAll("[data-person^='new:'] .field")].find((one) => one.textContent!.startsWith(wanted))!.querySelector("input")!, label);
      await (box as unknown as { type(words: string): Promise<void> }).type(words);
      await settle();
    };
    await fill("Role", "Clerk");
    await fill("Phone", "+65 6000 0001");
    expect(await paper()).toContain("ZZ Newcomer Clerk +65 6000 0001");
    await fill("Email", "zz@example.com");
    expect(await paper()).toContain("ZZ Newcomer Clerk zz@example.com / +65 6000 0001");
    expect(await page.$$(".tpl-paper .oak-field-blank")).toHaveLength(1);
    await page.locator('::-p-aria([name="Save"][role="button"])').click();
    await page.waitForFunction(() => document.querySelector(".tpl-status")?.textContent?.startsWith("Saved as version"));
    const { doc, state } = JSON.parse(await page.evaluate(() => (window as unknown as { saves: { json: string }[] }).saves.at(-1)!.json));
    const saved = checkLiveJson({ contentJson: doc, liveState: state });
    const key = saved.state.people[REPS]!.at(-1)!.key;
    expect(findLiveChangeProblem(live, saved, { [REPS]: [toLivePerson(newPersonRow("authorisedRepresentative", key))] })).toBeNull();
    expect(saved.state.people[SIGNERS]).toEqual(live.state.people[SIGNERS]);
    // The mark stays, and holds nothing up.
    expect(blankKeys(saved)).toEqual([]);
  }, 60_000);

  it("have nobody twice: whoever is found in the contacts and is in the list already, by their post or typed with that email, can't be ticked", async () => {
    const found = [{ ...party("contact:t", "ZZ Tan"), sources: ["contacts" as const], detail: "zz.tan@example.com" }, { ...party("contact:n", "ZZ New Comer"), sources: ["contacts" as const], detail: "ZZ@example.com" }, { ...party("contact:o", "ZZ Other"), sources: ["contacts" as const], detail: "zz.other@example.com" }];
    const typed = { ...live, state: { ...live.state, people: { ...live.state.people, [REPS]: [...live.state.people[REPS]!, { ...toLivePerson(newPersonRow("authorisedRepresentative", "new:n")), fields: { ...toLivePerson(newPersonRow("authorisedRepresentative", "new:n")).fields, name: { value: "ZZ Newcomer", source: "person" as const }, email: { value: "zz@example.com", source: "person" as const } } }] } } };
    await show({ live: typed, made: live, source: null, everyone: [party("contact:t", "ZZ Tan", "officer:a")], picks: { found } as never });
    await (await (await card()).waitForSelector("::-p-text(Add person)"))!.click();
    await settle();
    await (await (await card()).$("input[type=search]"))!.type("ZZ");
    await page.waitForSelector(".party-contact-search .party-list");
    expect(await (await card()).$$eval(".party-contact-search li", (all) => all.map((one) => [one.querySelector(".party-name")!.textContent, one.textContent!.includes("Already in the list"), one.querySelector("input")!.disabled]))).toEqual([["ZZ Tan", true, true], ["ZZ New Comer", true, true], ["ZZ Other", false, false]]);
  }, 60_000);

  it("whoever left the company and is added again from the contacts is a person of their own, whom the server takes", async () => {
    const contact = (source: "company" | "contact") => ({ key: "contact:l", idKey: null, fields: Object.fromEntries(Object.entries(toLivePerson(row("signer", "contact:l", "ZZ Left", "zz.left@example.com")).fields).map(([name, field]) => [name, { ...field, source }])) });
    const before = { ...live, state: { ...live.state, removedPeople: { ...live.state.removedPeople, [SIGNERS]: [{ ...contact("company"), parked: {} }] }, peopleOrder: { [SIGNERS]: ["officer:a", "officer:b", "contact:l"] } } };
    await show({ live: before, made: live, source: null, everyone: [party("contact:t", "ZZ Tan", "officer:a"), party("officer:b", "ZZ Lim")], picks: { "contact:l": [contact("contact")], found: [{ key: "contact:l", name: "ZZ Left", roles: [], sources: ["contacts"], corporate: false }] } });
    const signers = (await page.$$(".live-people"))[(await cards()).findIndex(([title]) => title === "Signs for the client")]!;
    expect(await signers.evaluate((el) => (el as HTMLElement).innerText)).toContain("Not on the company record any more");
    await (await signers.waitForSelector("::-p-text(Add person)"))!.click();
    await settle();
    await (await signers.$("input[type=search]"))!.type("ZZ Left");
    await (await signers.waitForSelector(".party-contact-search .party-list input"))!.click();
    await settle();
    expect(await signers.evaluate((el) => (el as HTMLElement).innerText)).not.toContain("Not on the company record any more");
    await page.locator('::-p-aria([name="Save"][role="button"])').click();
    await page.waitForFunction(() => document.querySelector(".tpl-status")?.textContent?.startsWith("Saved as version"));
    const { doc, state } = JSON.parse(await page.evaluate(() => (window as unknown as { saves: { json: string }[] }).saves.at(-1)!.json));
    const saved = checkLiveJson({ contentJson: doc, liveState: state });
    expect(saved.state.people[SIGNERS]!.at(-1)).toMatchObject({ key: "contact:l", fields: { name: { value: "ZZ Left", source: "contact" } } });
    expect(findLiveChangeProblem(before, saved, { [SIGNERS]: [contact("contact")] })).toBeNull();
    // The browser alone can't say so: the records must.
    expect(findLiveChangeProblem(before, saved, { [SIGNERS]: [contact("company")] })).not.toBeNull();
  }, 60_000);

  // GF5: the head and each row stood apart.
  it("print the head and the rows as one table without gaps: on the page, in the PDF and in Word", async () => {
    const gaps = (at: Page, within: string) => at.$$eval(within + " table", (all) => all.slice(1).map((one, i) => Math.abs(one.getBoundingClientRect().top - all[i]!.getBoundingClientRect().bottom)));
    // The left edge of each cell, row by row.
    const edges = (at: Page, within: string) => at.$$eval(within + " tr", (all) => all.map((one) => [...one.children].map((cell) => Math.round(cell.getBoundingClientRect().left)).join(" ")));
    // The cells of a table made of these rows as it prints.
    const print = async (rows: string, names: string[]) => {
      const W = wordSample();
      let id = 0;
      const { doc } = await convertOakDoc(await W.file(W.text("ZZ Open") + W.table([rows]) + W.text("ZZ After")), () => "s" + ++id);
      const tab = await browser.newPage();
      await tab.setContent("<style>" + templatePageCss("gelasio") + "</style>" + renderLiveHtml(makeLiveExample(doc, { [REPS]: names.map((name, at) => row("authorisedRepresentative", "officer:" + at, name)) })));
      const found = await edges(tab, "body");
      await tab.close();
      return found;
    };
    const drawn = await gaps(page, ".tpl-paper");
    expect(new Set(await edges(page, ".tpl-paper")).size).toBe(1);
    const html = renderLiveHtml(live);
    const sheet = await browser.newPage();
    await sheet.setContent("<style>" + templatePageCss("gelasio") + "</style>" + html);
    const printed = await gaps(sheet, "body");
    expect(new Set(await edges(sheet, "body")).size).toBe(1);
    await sheet.close();
    // On the page three pieces meet in one line; the print is one table.
    expect(drawn).toHaveLength(2);
    for (const gap of drawn) expect(gap).toBeLessThanOrEqual(1.5);
    expect(printed).toHaveLength(0);
    // As wide as the browser makes the columns of the same table when it was never cut, also with a merged cell in its last row: by all its words.
    const W = wordSample();
    const cell = (inner: string, more = "") => "<w:tc><w:tcPr>" + more + "</w:tcPr>" + inner + "</w:tc>";
    const total = W.row([cell(W.text("ZZ Total"), '<w:gridSpan w:val="2"/>'), cell(W.text("ZZ 100"))]);
    const long = "ZZ a much longer clause that fills the wide column and wraps over a number of lines";
    const names = ["ZZ Tan", "ZZ Lim Wei Longer Name"];
    for (const [head, body, foot] of [[["ZZ N", "ZZ Role", "ZZ X"], (name: string) => [name, W.text("Director"), W.text("ZZ")], total], [["1.", long], (name: string) => [W.text("2."), name], ""]] as [string[], (name: string) => string[], string][]) {
      const cut = await print([W.row(head.map((one) => W.text(one))), W.repeat(REPS, W.row(body(W.p(W.field("authorisedRepresentative.name")))))].join("") + foot, names);
      const whole = await print(W.row(head.map((one) => W.text(one))) + names.map((name) => W.row(body(W.text(name)))).join("") + foot, []);
      expect(cut).toEqual(whole);
      expect(cut.length).toBe(foot ? 4 : 3);
    }
    const file = await buildDocx({ title: "ZZ", bodyHtml: html, pageFont: "gelasio", follows: false, pageSize: "A4", margins: { top: 25, right: 20, bottom: 25, left: 20 }, headerHtml: "", footerHtml: "" } as Parameters<typeof buildDocx>[0]);
    const xml = await (await JSZip.loadAsync(file)).file("word/document.xml")!.async("string");
    // Word joins tables that have nothing between them.
    expect(xml.match(/<\/w:tbl>(?!<w:tbl>)/g)).toHaveLength(1);
  }, 60_000);
});
