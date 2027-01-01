import { existsSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, beforeEach, describe, expect, it, onTestFinished } from "vitest";
import { checkLiveJson } from "@/lib/live-doc/check-live-json";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { chromePath } from "@/lib/pdf/chrome-path";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import type { CompanySource } from "@/lib/templates/company-answers/company-answer-types";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { makeLiveExample } from "../helpers/make-live-example";
import { openLiveScreen, type LiveScreenProps } from "../helpers/open-live-screen";

// The screen of a made document in a real Chrome, with its real keyboard and clipboard: skipped when Chrome is not installed. No server and no
// network: what the two server actions do has its own tests (live-documents.test.ts).
const line = (text: string): TiptapNode => ({ type: "paragraph", attrs: { textAlign: null }, content: [{ type: "text", text }] });
const section = (id: string, title: string, attrs: Partial<SectionAttrs>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, title, "on"), ...attrs }, content });
const HEAD: TiptapNode = { type: "heading", attrs: { textAlign: null, level: 2 }, content: [{ type: "text", text: "Directors' resolutions in writing" }] };
const TEMPLATE: TiptapNode = {
  type: "doc",
  content: [
    section("open", "Heading and opening", { use: "required" }, HEAD, line("{{company.name}} (UEN {{company.uen}}), the Company. Agreed on {{meeting.date}}.")),
    section("app", "Appointment of director", { use: "required", numbered: true }, line("That {{new.director}} be appointed a director."), line("That the consent of {{new.director}} be noted.")),
    section("nom", "Nominee director", { use: "off", numbered: true, rule: { field: "nominee", op: "equals", value: "Yes" } }, line("That {{new.director}} is a nominee.")),
    section("bank", "Bank account", { numbered: true }, line("That an account of {{company.name}} be opened with {{bank.name}}.")),
    section("end", "Signatures", { use: "required" }, line("Dated {{meeting.date}}. Signed by the directors:")),
  ],
};
const spec = (key: string, label: string, type: FieldSpec["type"]): FieldSpec => ({ key, label, type, choices: [], source: "stored" });
const SPECS = [spec("meeting.date", "Date of the resolutions", "date"), spec("new.director", "New director", "person"), spec("nominee", "Nominee director?", "boolean"), spec("bank.name", "Bank", "text")];
const DATA = { company: { name: "ZZ Kopi Lane Pte. Ltd.", uen: "ZZ0000001A" }, "meeting.date": "15 January 2027", "new.director": null, nominee: "No", "bank.name": null };
const LIVE = makeLiveExample(TEMPLATE, DATA, { specs: SPECS });
const SOURCE: CompanySource = { companyId: "zz", companyName: "ZZ Kopi Lane Pte. Ltd.", contactsHidden: true, fees: null, people: [{ key: "officer:zz1", name: "ZZ Siti Rahman", headings: ["directors"], corporate: false, detail: "" }] };
const PICKS = { "officer:zz1": { "new.director": { value: "ZZ Siti Rahman", source: "company", sourceNote: null, idKey: null } } };
// The names and colours of the marks for editing.
const MARKS = /oak-field|mark-(open|filled)|#?(FED7AA|DCFCE7|C2410C)|rgb\((254, 215, 170|220, 252, 231)/i;
type Win = { saves: { revision: number; json: string }[]; refuse?: string; went: string[]; asked: unknown[]; hold: Promise<void> | null; letGo(): void };

describe.skipIf(!existsSync(chromePath()))("the screen of a made document in Chrome", () => {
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
  beforeEach(() => show({ live: LIVE, made: LIVE, source: SOURCE, picks: PICKS }));

  const paper = () => page.$eval(".tpl-paper", (el) => (el as HTMLElement).innerText.replace(/\s+/g, " "));
  const said = (selector: string) => page.$eval(selector, (el) => (el as HTMLElement).innerText);
  const button = (name: string) => page.locator(`::-p-aria([name="${name}"][role="button"])`).click();
  const settle = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done, 30))));
  const keys = async (key: "a" | "c" | "v" | "z" | "s", command?: string) => {
    await page.keyboard.down("Control");
    await page.keyboard.press(key, command ? { commands: [command] } : {});
    await page.keyboard.up("Control");
    await settle();
  };
  const box = (name: string) => `[name="live-${name}"]`;
  const fillBox = async (selector: string, text: string) => {
    // In the middle of the window: one half under the bar at the foot comes out from under it on the first click.
    await page.$eval(selector, (el) => el.scrollIntoView({ block: "center" }));
    await page.click(selector, { count: 3 });
    await page.keyboard.press("Backspace");
    await page.keyboard.type(text);
    await settle();
  };
  const field = async (index: number) => {
    // Once the page stands still: after typing it glides to the changed place, and on a slow computer the click came down beside the field.
    await page.evaluate(async (at) => {
      const top = () => document.querySelectorAll(".tpl-paper .oak-field")[at]!.getBoundingClientRect().top;
      for (let still = 0, last = top(); still < 8; last = top()) {
        await new Promise((done) => requestAnimationFrame(done));
        still = top() === last ? still + 1 : 0;
      }
    }, index);
    await (await page.$$(".tpl-paper .oak-field"))[index]!.click();
    await page.waitForSelector(".live-pop");
  };
  // Saves, and gives what was sent once the server's own check has accepted it.
  const save = async (): Promise<LiveDocument> => {
    await button("Save");
    await page.waitForFunction(() => document.querySelector(".tpl-status")?.textContent?.startsWith("Saved as version"));
    const sent = await page.evaluate(() => (window as unknown as Win).saves.at(-1)!.json);
    const { doc, state } = JSON.parse(sent);
    return checkLiveJson({ contentJson: doc, liveState: state }, LIVE);
  };

  it("an answer typed at the left shows everywhere, a blank goes, and the save holds only the changed value", async () => {
    expect(await said(".live-strip")).toContain("3 to fill in");
    expect(await said(".tpl-status")).toBe("Saved as version 1.");
    await fillBox(box("bank.name"), "ZZ Bank");
    expect(await paper()).toContain("be opened with ZZ Bank.");
    expect(await said(".live-strip")).toContain("2 to fill in");
    expect(await said(".tpl-status")).toBe("Not saved yet.");
    const saved = await save();
    expect(saved.doc).toEqual(LIVE.doc);
    expect(saved.state.fields["bank.name"]).toMatchObject({ value: "ZZ Bank", source: "person", byId: "zz-user" });
    expect(await said(".tpl-status")).toBe("Saved as version 2.");
  });

  it("a person of the company is picked at the left and stands in both places", async () => {
    await page.select(box("new.director"), "officer:zz1");
    await settle();
    expect((await paper()).match(/ZZ Siti Rahman/g)).toHaveLength(2);
    expect(await page.evaluate(() => (window as unknown as Win).asked)).toEqual([{ person: "officer:zz1", origin: "listed" }]);
    expect((await save()).state.fields["new.director"]).toMatchObject({ value: "ZZ Siti Rahman", source: "company" });
  });

  it("a rule switches its section, says so, and Undo in the message puts back the answer and the section", async () => {
    await page.select(box("nominee"), "Yes");
    await settle();
    expect(await paper()).toContain("is a nominee");
    expect(await said("body")).toContain("“Nominee director” is now on, by its rule.");
    expect(await said(".live-side")).toContain("By rule: Nominee director? is Yes");
    expect(await page.$eval('.live-side input[role=switch][aria-label="Nominee director"]', (el) => (el as HTMLInputElement).checked)).toBe(true);
    await button("Undo");
    await settle();
    expect(await paper()).not.toContain("is a nominee");
    expect(await page.$eval(box("nominee"), (el) => (el as HTMLSelectElement).value)).toBe("No");
  });

  it("a section switched off and on keeps the words typed in it, and its number follows", async () => {
    const tick = async () => {
      await page.click(`.live-side input[role=switch][aria-label="Bank account"]`);
      await settle();
    };
    await page.evaluate(() => {
      const last = [...document.querySelectorAll(".tpl-paper p")].find((one) => one.textContent?.startsWith("That an account"))!;
      (last.closest(".ProseMirror") as HTMLElement).focus();
      getSelection()!.setPosition(last.firstChild!, 4);
    });
    await settle();
    await page.keyboard.type(" ZZ typed");
    await settle();
    expect(await paper()).toContain("That ZZ typed an account");
    expect(await page.$$(".oak-own")).toHaveLength(1);
    await tick();
    expect(await paper()).not.toContain("ZZ typed");
    expect((await save()).state.sections.bank).toMatchObject({ on: false, by: "person" });
    await tick();
    expect(await paper()).toContain("That ZZ typed an account");
    expect((await save()).state.sections.bank).toMatchObject({ on: true, by: "person", parked: null });
  });

  it("a clicked field says where it is used, changes everywhere, or becomes my own text in one place", async () => {
    await page.select(box("new.director"), "officer:zz1");
    await settle();
    await field(3);
    expect(await said(".live-pop")).toContain("Change in all 2 places");
    expect(await said(".live-pop")).toContain("From: The company's record");
    await page.keyboard.press("Escape");
    expect(await page.$(".live-pop")).toBeNull();
    await field(3);
    await button("Only here, as my own text");
    await settle();
    await fillBox(box("bank.name"), "x");
    await page.select(box("new.director"), "");
    await settle();
    expect(await paper()).toContain("That ZZ Siti Rahman be appointed");
    expect(await paper()).toContain("the consent of New director be noted");
    // The other way: the value typed in the box of the field goes everywhere it stands.
    await field(0);
    await fillBox('[name="live-field"]', "ZZ New Name Ltd.");
    expect(await paper()).not.toContain("ZZ New Name");
    await page.keyboard.press("Enter");
    await settle();
    expect((await paper()).match(/ZZ New Name Ltd\./g)).toHaveLength(2);
  });

  it("Next blank opens each blank in turn until none is left", async () => {
    await button("Next blank");
    await page.waitForSelector(".live-pop");
    await page.select('[name="live-field"]', "officer:zz1");
    await settle();
    await button("Fill in all 2 places");
    await settle();
    await button("Next blank");
    await page.waitForSelector(".live-pop");
    await page.keyboard.type("ZZ Bank");
    await page.keyboard.press("Enter");
    await settle();
    expect(await said(".live-strip")).toContain("Nothing missing");
  });

  it("copied and pasted, a field this document has stays a field; one from another document arrives as words", async () => {
    await page.$eval(".tpl-paper h2", (el) => el.scrollIntoView({ block: "center" }));
    await page.click(".tpl-paper h2");
    await keys("a");
    await keys("c", "copy");
    await show({ live: makeLiveExample({ type: "doc", content: [section("one", "ZZ other", {}, line("ZZ {{bank.name}}"))] }, { "bank.name": "ZZ Bank" }, { specs: SPECS }), made: null, source: null });
    await page.click(".tpl-paper p");
    await keys("a");
    await keys("v", "paste");
    await page.waitForFunction(() => document.querySelector(".tpl-paper")!.textContent!.includes("Directors"));
    const text = await paper();
    expect(text).toContain("ZZ Kopi Lane Pte. Ltd. (UEN ZZ0000001A)");
    expect(text).toContain("That [New director] be appointed");
    expect(text).toContain("be opened with ZZ Bank.");
    expect(await page.$$(".tpl-paper .oak-field")).toHaveLength(1);
    expect(await page.$$(".tpl-paper .tpl-sec")).toHaveLength(1);
  });

  it("Ctrl+Z takes back a whole typed answer, and typing over a chosen field makes it text", async () => {
    await fillBox(box("bank.name"), "ZZ Bank");
    await page.$eval(".tpl-paper h2", (el) => el.scrollIntoView({ block: "center" }));
    await page.click(".tpl-paper h2");
    await keys("z");
    expect(await said(".live-strip")).toContain("3 to fill in");
    expect(await said(".tpl-status")).toBe("Saved as version 1.");
    await field(1);
    await page.keyboard.press("Escape");
    await page.keyboard.type("ZZ typed");
    await settle();
    expect(await paper()).toContain("(UEN ZZ typed), the Company");
    expect(JSON.stringify((await save()).doc)).not.toContain("company.uen");
  });

  it("a refused save says why, keeps the changes and can be tried again", async () => {
    await fillBox(box("bank.name"), "ZZ Bank");
    await page.evaluate(() => void ((window as unknown as Win).refuse = "ZZ refused."));
    await keys("s");
    expect(await said(".form-error")).toBe("ZZ refused.");
    expect(await said(".tpl-status")).toBe("Not saved yet.");
    await page.evaluate(() => void delete (window as unknown as Win).refuse);
    expect((await save()).state.fields["bank.name"]!.value).toBe("ZZ Bank");
    expect(await page.$(".form-error")).toBeNull();
  });

  const went = () => page.evaluate(() => (window as unknown as Win).went);
  const openHistory = async () => {
    await page.evaluate(() => {
      const link = document.querySelector<HTMLAnchorElement>("#zz-history") ?? document.body.appendChild(document.createElement("a"));
      Object.assign(link, { id: "zz-history", href: "/documents/generated/zz/history", textContent: "History" });
      link.click();
    });
    await settle();
  };

  it("History saves first and is followed once it is saved; a refused save stays", async () => {
    await fillBox(box("bank.name"), "ZZ Bank");
    await page.evaluate(() => void ((window as unknown as Win).refuse = "ZZ refused."));
    await openHistory();
    expect(await went()).toEqual([]);
    expect(await said(".form-error")).toBe("ZZ refused.");
    await page.evaluate(() => void delete (window as unknown as Win).refuse);
    await openHistory();
    expect(await went()).toEqual(["/documents/generated/zz/history"]);
    expect(await said(".tpl-status")).toBe("Saved as version 2.");
    expect(await said("body")).not.toContain("Leave without saving?");
  });

  it("History waits for a save that is running, and stays when more was typed meanwhile", async () => {
    await fillBox(box("bank.name"), "ZZ Bank");
    await page.evaluate(() => {
      const win = window as unknown as Win;
      win.hold = new Promise((done) => (win.letGo = done));
    });
    await keys("s");
    await openHistory();
    await page.type(box("bank.name"), " x");
    await page.evaluate(() => (window as unknown as Win).letGo());
    await settle();
    expect(await page.evaluate(() => (window as unknown as Win).saves.length)).toBe(1);
    expect(await went()).toEqual([]);
    expect(await said("body")).toContain("You typed more while the text was saving.");
    expect(await said(".tpl-status")).toBe("Not saved yet.");
  });

  it("another financial year leaves the directors' fees a marked blank, and going back returns them", async () => {
    const year = { ...spec("closing", "Closing", "text"), documentYear: true as const };
    const live = makeLiveExample({ type: "doc", content: [line("Closing {{closing}}: fees {{company.directorsFees}}.")] }, { closing: "31 Dec 2025", company: { directorsFees: "USD 1,000.00" } }, { specs: [year] });
    await show({ live, made: live, source: null });
    await fillBox(box("closing"), "31 Dec 2024");
    expect(await paper()).not.toContain("1,000.00");
    expect(await said(".live-strip")).toContain("1 to fill in");
    await fillBox(box("closing"), "31 Dec 2025");
    expect(await paper()).toContain("fees USD 1,000.00.");
  });

  it("the page is at the left and its questions at the right, in sight while all of them fit; longer ones go with the page, and a phone shows one of the two", async () => {
    const at = (selector: string) => page.$eval(selector, (el) => (({ left, top, right, bottom, height }) => ({ left, top, right, bottom, height }))(el.getBoundingClientRect()));
    expect((await at(".live-page")).right).toBeLessThan((await at(".live-side")).left);
    await page.setViewport({ width: 1440, height: 1600 });
    await settle();
    expect(await page.$(".live-side[data-fits]")).not.toBeNull();
    // Less high than the questions: nothing of them may be cut off, so they scroll with the page.
    await page.setViewport({ width: 1440, height: 420 });
    await settle();
    expect(await page.$(".live-side[data-fits]")).toBeNull();
    await page.setViewport({ width: 390, height: 844 });
    await settle();
    const heights = async () => [(await at(".live-page")).height > 0, (await at(".live-side")).height > 0];
    expect(await heights()).toEqual([true, false]);
    await page.locator(".live-view ::-p-text(People and sections)").click();
    await settle();
    expect(await heights()).toEqual([false, true]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await page.setViewport({ width: 1440, height: 1000 });
  });

  it.each([[1440, 700], [1920, 800], [390, 700]])("at %i wide the page scrolls once, nothing in it by itself, and no bar hides the box one is in", async (width, height) => {
    // Also on a slow phone: there a page that scrolled for the hidden paper pushed the box under the bar.
    if (width < 860) await page.emulateCPUThrottling(12);
    onTestFinished(async () => {
      await page.emulateCPUThrottling(null);
      await page.setViewport({ width: 1440, height: 1000 });
    });
    await page.setViewport({ width, height });
    const long = makeLiveExample({ type: "doc", content: Array.from({ length: 14 }, (_, i) => line("ZZ " + i + " {{zz.q" + i + "}}.")) }, {}, {});
    await show({ live: long, made: long, source: null });
    if (width < 860) await page.locator(".live-view ::-p-text(People and sections)").click();
    expect(await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("body *")].filter((one) => /auto|scroll/.test(getComputedStyle(one).overflowY) && one.scrollHeight > one.clientHeight + 1).map((one) => one.className))).toEqual([]);
    for (const at of [13, 0, 7]) {
      await page.focus(box("zz.q" + at));
      await new Promise((done) => setTimeout(done, 700));
      const seen = await page.evaluate((name) => {
        const [input, bar] = [document.querySelector(name)!, document.querySelector(".tpl-save-row.stuck")!].map((one) => one.getBoundingClientRect());
        return input!.top >= 0 && input!.bottom <= bar!.top;
      }, box("zz.q" + at));
      expect(seen, "question " + at).toBe(true);
    }
    // A box half under the bar comes out from under it when it is tapped.
    await page.evaluate((name) => {
      const input = document.querySelector<HTMLElement>(name)!;
      (document.activeElement as HTMLElement).blur();
      scrollBy(0, input.getBoundingClientRect().top + 12 - document.querySelector(".tpl-save-row.stuck")!.getBoundingClientRect().top);
    }, box("zz.q5"));
    const { x, top } = await page.$eval(box("zz.q5"), (el) => ({ x: el.getBoundingClientRect().left + 40, top: el.getBoundingClientRect().top }));
    await page.mouse.click(x, top + 5);
    await new Promise((done) => setTimeout(done, 400));
    expect(await page.evaluate((name) => document.activeElement === document.querySelector(name) && document.activeElement!.getBoundingClientRect().bottom <= document.querySelector(".tpl-save-row.stuck")!.getBoundingClientRect().top, box("zz.q5"))).toBe(true);
  });

  it("a blank is orange with a dashed line and its name, a value green; both are gone in what is saved and when the page is printed", async () => {
    const look = (selector: string) => page.$eval(".tpl-paper " + selector, (el) => (({ backgroundColor, borderBottomStyle }) => [backgroundColor, borderBottomStyle])(getComputedStyle(el)));
    expect(await said(".tpl-paper .oak-field-blank")).toBe("New director");
    expect(await look(".oak-field-blank")).toEqual(["rgb(254, 215, 170)", "dashed"]);
    expect(await look(".oak-field-filled")).toEqual(["rgb(220, 252, 231)", "none"]);
    expect(await page.$$eval(".live-side .mark-open", (all) => all.map((one) => one.firstElementChild!.textContent))).toEqual(["New director", "Bank"]);
    await fillBox(box("bank.name"), "ZZ Bank");
    expect(await page.$$(".live-side .mark-open")).toHaveLength(1);
    await page.emulateMediaType("print");
    expect(await look(".oak-field-blank")).toEqual(["rgba(0, 0, 0, 0)", "none"]);
    expect(await look(".oak-field-filled")).toEqual(["rgba(0, 0, 0, 0)", "none"]);
    await page.emulateMediaType("screen");
    const saved = await save();
    expect(JSON.stringify(saved) + renderLiveHtml(saved)).not.toMatch(MARKS);
  });

  it("the keyboard goes from a box to its place in the text, opens it there, and goes back to the box", async () => {
    await page.focus(box("bank.name"));
    await settle();
    expect(await page.$$(".oak-field-on")).toHaveLength(1);
    await page.keyboard.press("Escape");
    await settle();
    expect(await page.evaluate(() => document.activeElement?.className)).toContain("ProseMirror");
    expect(await said(".tpl-paper .ProseMirror-selectednode")).toBe("Bank");
    await page.keyboard.press("Enter");
    await page.waitForSelector(".live-pop");
    await button("Go to its box");
    await settle();
    expect(await page.evaluate(() => document.activeElement?.getAttribute("name"))).toBe("live-bank.name");
  });

  it("a record value that was typed over offers the record's own again", async () => {
    await page.$eval(".live-details summary", (el) => el.scrollIntoView({ block: "center" }));
    await page.click(".live-details summary");
    await fillBox(box("company.name"), "ZZ New Name Ltd.");
    expect((await paper()).match(/ZZ New Name Ltd\./g)).toHaveLength(2);
    await page.locator(".live-side ::-p-text(Use the record)").click();
    await settle();
    expect((await paper()).match(/ZZ Kopi Lane Pte\. Ltd\./g)).toHaveLength(2);
    expect((await save()).state.fields["company.name"]).toMatchObject({ source: "company" });
  });

  // Regression: "use {{> bank}} here" was taken as an answer without a word, and refused only at Finalise, as a section.
  it("a code typed as an answer is said under its box and in the field's own box, and can't become own words there", async () => {
    await fillBox(box("bank.name"), "use {{> bank}} here");
    const under = '[data-live-key="bank.name"] [data-field-error]';
    expect(await said(under)).toBe("“{{> bank}}” would print as it stands. Write the words you want instead.");
    await fillBox(box("bank.name"), "ZZ Bank");
    expect(await page.$(under)).toBeNull();
    // The page may still be on its way to the place of the answer: a click aimed before would land beside it.
    await page.evaluate(async () => {
      for (let still = 0, last = scrollY; still < 5; last = scrollY) {
        await new Promise((done) => setTimeout(done, 50));
        still = scrollY === last ? still + 1 : 0;
      }
    });
    const at = await page.evaluateHandle(() => [...document.querySelectorAll(".tpl-paper .oak-field")].find((one) => one.textContent === "ZZ Bank")!);
    await (at.asElement() as import("puppeteer-core").ElementHandle<Element>).click();
    await page.waitForSelector(".live-pop");
    await fillBox(".live-pop [name=live-field]", "[missing section: annex B]");
    expect(await said(".live-pop")).toContain("“[missing section: annex B]” would print as it stands.");
    await page.keyboard.press("Enter");
    await settle();
    expect(await page.$(".live-pop")).not.toBeNull();
    expect(await paper()).not.toContain("annex B");
  });

  it("a code typed as the name of somebody of no record is said under that box", async () => {
    await page.select(box("new.director"), "other");
    await settle();
    await fillBox('[name="live-new.director-typed"]', "{{> zz-name}}");
    expect(await said('[data-live-key="new.director"] [data-field-error]')).toContain("“{{> zz-name}}” would print as it stands.");
  });

  it("an older draft with such an answer leads to its box, also on a narrow screen", async () => {
    const { fields } = LIVE.state;
    const older = { ...LIVE, state: { ...LIVE.state, fields: { ...fields, "bank.name": { ...fields["bank.name"]!, value: "use {{> bank}} here" } } } };
    onTestFinished(() => page.setViewport({ width: 1440, height: 1000 }));
    for (const width of [1440, 1920, 720, 390]) {
      await page.setViewport({ width, height: 700 });
      await show({ live: older, made: older, source: SOURCE, stops: ["The answer to “Bank” in ZZ UX TEST Letter says “{{> bank}}”, which would print as it stands. Change it in the answer."] });
      if (process.env.ZZ_SHOT) await page.screenshot({ path: process.env.ZZ_SHOT + "/stop-" + width + ".png" });
      await button("Show the answer");
      await settle();
      expect(await page.evaluate(() => {
        const { top, bottom } = document.activeElement!.getBoundingClientRect();
        return { name: document.activeElement!.getAttribute("name"), seen: top >= 0 && bottom <= innerHeight && bottom > top };
      }), String(width)).toEqual({ name: "live-bank.name", seen: true });
      if (!process.env.ZZ_SHOT) continue;
      for (const theme of ["light", "dark"]) {
        await page.evaluate((one) => document.documentElement.setAttribute("data-theme", one), theme);
        await page.screenshot({ path: process.env.ZZ_SHOT + "/answer-" + width + "-" + theme + ".png", fullPage: false });
      }
      await page.evaluate(() => document.documentElement.setAttribute("data-theme", "light"));
    }
  });

  it("typing in a 60-page document keeps up", async () => {
    const pages = Array.from({ length: 60 }, (_, i) => section("s" + i, "ZZ part " + i, { numbered: true }, ...Array.from({ length: 12 }, () => line("That {{company.name}} and {{new.director}} agree " + "ZZ words of a clause ".repeat(12)))));
    const long = makeLiveExample({ type: "doc", content: pages }, DATA, { specs: SPECS });
    await show({ live: long, made: long, source: SOURCE });
    await page.click(".tpl-paper p");
    const text = "ZZ typed in a long document";
    const start = Date.now();
    await page.keyboard.type(text);
    await settle();
    const each = (Date.now() - start) / text.length;
    expect(await paper()).toContain(text);
    console.info("60 pages: " + Math.round(each) + " ms a letter");
    expect(each).toBeLessThan(250);
  }, 60_000);
});
