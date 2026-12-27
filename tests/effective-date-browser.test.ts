import { existsSync, mkdirSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { LiveField } from "@/lib/live-doc/live-state-schema";
import { chromePath } from "@/lib/pdf/chrome-path";
import { makeLiveExample } from "./helpers/make-live-example";
import { openLiveScreen, type LiveScreenProps } from "./helpers/open-live-screen";

const KEY = "agreement.effectiveDate";
const WRONG = "This draft printed 25 Nov 2026 as the effective date, which its agreement does not give.";
const line = (text: string) => ({ type: "paragraph", attrs: { textAlign: null }, content: [{ type: "text", text }] });

// The effective date of a made draft on the screen it is edited on, in a real Chrome: skipped when Chrome is not installed. No server and no network. ZZ_SHOT: a folder for pictures.
describe.skipIf(!existsSync(chromePath()))("the effective date of a draft in Chrome", () => {
  let browser: Browser;
  let page: Page;
  let show: (props: LiveScreenProps) => Promise<void>;
  const shots = process.env.ZZ_SHOT;
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    page = await browser.newPage();
    show = await openLiveScreen(page);
  }, 60_000);
  afterAll(() => browser?.close());

  const draft = (field: Partial<LiveField>): LiveDocument => {
    const live = makeLiveExample({ type: "doc", content: [line("ZZ UX TEST engagement letter with {{company.name}}."), ...Array.from({ length: 30 }, () => line("ZZ made-up words of a letter.")), line("It takes effect on {{" + KEY + "}}.")] }, { company: { name: "ZZ Harbour Kite" }, agreement: { effectiveDate: "" } });
    return { ...live, state: { ...live.state, fields: { ...live.state.fields, [KEY]: { ...live.state.fields[KEY]!, type: "date", label: "Effective date", value: "", source: "agreement", sourceNote: "on signing", ...field } } } };
  };
  const open = async (field: Partial<LiveField>, more: Partial<LiveScreenProps> = {}) => {
    const live = draft(field);
    await show({ live, made: live, source: null, ...more });
  };
  const settle = () => page.evaluate(() => new Promise((done) => setTimeout(done, 150)));
  const text = () => page.evaluate(() => document.body.innerText);
  const press = async (words: string) => {
    await page.evaluate((label) => [...document.querySelectorAll("button")].find((one) => one.textContent === label)!.click(), words);
    await settle();
  };
  const picture = async (name: string) => {
    if (!shots) return;
    mkdirSync(shots, { recursive: true });
    for (const theme of ["light", "dark"]) {
      await page.evaluate((one) => void (document.documentElement.dataset.theme = one), theme);
      await page.screenshot({ path: shots + "/" + name + "-" + page.viewport()!.width + "-" + theme + ".png" as `${string}.png` });
    }
    await page.evaluate(() => void (document.documentElement.dataset.theme = "light"));
  };
  const box = '.live-box[data-live-key="' + KEY + '"]';
  const typed = () => page.$eval(box + " input", (input) => (input as HTMLInputElement).value);
  const isWide = () => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);

  it.each([1920, 1440, 720])("says why it is open again and leads to it (M1), at %i px", async (width) => {
    await page.setViewport({ width, height: 1000 });
    await open({}, { dateNotice: WRONG });
    await page.evaluate(() => scrollTo(0, 0));
    expect(await text()).toContain(WRONG + " Type a date or choose the words, then save.");
    expect(await text()).not.toContain("came from Word");
    expect(await isWide()).toBe(false);
    await picture("banner");
    await press("Go to the date");
    // The box of the field stands open in the text, in sight.
    const at = await page.$eval(".live-pop", (pop) => ({ top: pop.getBoundingClientRect().top, bottom: pop.getBoundingClientRect().bottom, says: pop.textContent }));
    expect(at.says).toContain("Effective date");
    expect(at.top).toBeGreaterThanOrEqual(0);
    expect(at.bottom).toBeLessThanOrEqual(1000);
    await picture("banner-field");
  }, 60_000);

  it("says an old conversion as it did, and a day of activation as one, each alone", async () => {
    await page.setViewport({ width: 1440, height: 1000 });
    await open({}, { mended: true });
    expect(await text()).toContain("came from Word with a mistake");
    expect(await text()).not.toContain("Go to the date");
    await open({ value: "10 Dec 2026", sourceNote: "the day it was activated" }, { dateNotice: "This draft had no effective date and now shows 10 Dec 2026, the day the agreement was activated." });
    expect(await text()).toContain("the day the agreement was activated. Check it, then save.");
    expect(await text()).toContain("The agreement, the day it was activated");
    expect(await text()).not.toContain("came from Word");
  }, 60_000);

  it.each([1920, 1440, 720])("puts a date typed here into the agreement at a press, and only then (S4), at %i px", async (width) => {
    await page.setViewport({ width, height: 1000 });
    await open({ value: "5 Jan 2027", source: "person" }, { agreementDate: { canGive: true } });
    if (width === 720) await press("People and sections");
    const asked = () => page.evaluate(() => (window as unknown as { asked: string[] }).asked);
    expect(await page.$eval(box, (one) => one.textContent)).toContain("Only in this document.");
    expect(await asked()).toEqual([]);
    await page.$eval(box, (one) => one.scrollIntoView({ block: "center" }));
    await picture("only-here");
    await page.evaluate(() => void ((window as unknown as { refuse: string | null }).refuse = "ZZ refused."));
    await press("Put it into the agreement too");
    expect(await text()).toContain("ZZ refused.");
    await page.evaluate(() => void ((window as unknown as { refuse: string | null }).refuse = null));
    await press("Put it into the agreement too");
    expect(await asked()).toEqual(["2027-01-05", "2027-01-05"]);
    expect(await page.$eval(box, (one) => one.textContent)).toContain("The agreement has this date too.");
    expect(await isWide()).toBe(false);
  }, 60_000);

  const put = (name: string, value: unknown) => page.evaluate((key, json) => void ((window as unknown as Record<string, unknown>)[key] = JSON.parse(json)), name, JSON.stringify(value));

  it.each([1920, 1440, 720])("asks before it unlocks a finalised letter, names it, and says what was unlocked, at %i px", async (width) => {
    await page.setViewport({ width, height: 1000 });
    await open({ value: "5 Jan 2027", source: "person" }, { agreementDate: { canGive: true } });
    if (width === 720) await press("People and sections");
    const says = () => page.$eval(box, (one) => one.textContent);
    const asked = () => page.evaluate(() => (window as unknown as { asked: string[] }).asked);
    await put("finalised", "ZZ UX TEST Engagement letter");
    await press("Put it into the agreement too");
    expect(await says()).toContain("This unlocks the finalised letter “ZZ UX TEST Engagement letter”, which then has to be saved and finalised again.");
    await page.$eval(box, (one) => one.scrollIntoView({ block: "center" }));
    await picture("unlock");
    expect(await isWide()).toBe(false);
    await press("Cancel");
    expect(await says()).toContain("Only in this document.");
    expect(await asked()).toEqual(["2027-01-05"]);
    await press("Put it into the agreement too");
    await press("Unlock it and put the date in");
    expect(await asked()).toEqual(["2027-01-05", "2027-01-05", "2027-01-05 unlock"]);
    expect(await says()).toContain("The agreement has this date too. “ZZ UX TEST Engagement letter” was unlocked: open it, save it and finalise it again.");
    await picture("unlocked");
    await put("finalised", null);
  }, 60_000);

  it.each([1920, 1440, 720])("shows the agreement's date once the words were saved over it, says so, and has nothing left to save, at %i px", async (width) => {
    await page.setViewport({ width, height: 1000 });
    await open({ value: "5 Jan 2027", sourceNote: null }, { dateInstead: { text: "The agreement has 5 Jan 2027", forWords: true } });
    if (width === 720) await press("People and sections");
    await press("Print “the date of signing” instead");
    expect(await page.$eval(box, (one) => one.textContent)).toContain("The agreement has 5 Jan 2027. Save puts that in.");
    await page.$eval(box, (one) => one.scrollIntoView({ block: "center" }));
    await picture("instead");
    await put("stored", { field: { ...draft({}).state.fields[KEY]!, value: "5 Jan 2027", source: "agreement", sourceNote: null }, because: "The agreement has 5 Jan 2027" });
    await press("Save");
    expect(await typed()).toBe("5 Jan 2027");
    expect(await text()).toContain("Saved as version 2. The agreement has 5 Jan 2027, so that is in the document now.");
    expect(await text()).toContain("Saved as version 2.\n");
    expect(await text()).not.toContain("Not saved yet.");
    expect(await page.$eval(box, (one) => one.textContent)).not.toContain("Save puts that in");
    await picture("instead-saved");
    await put("stored", null);
  }, 60_000);

  it("keeps the typed date over the words and back, and says what the agreement says once the box is blank again", async () => {
    await page.setViewport({ width: 1440, height: 1000 });
    await open({ value: "5 Jan 2027", source: "person" });
    await press("Print “the date of signing” instead");
    expect(await typed()).toBe("the date of signing");
    await press("Choose a date instead");
    expect(await typed()).toContain("2027");
    await open({});
    await press("Print “the date of signing” instead");
    expect(await text()).not.toContain("The agreement says");
    await press("Choose a date instead");
    expect(await typed()).toBe("");
    expect(await text()).toContain("The agreement says: on signing");
  }, 60_000);
});
