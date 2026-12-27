import { existsSync } from "node:fs";
import puppeteer, { type Browser } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { showScreenCode } from "../helpers/show-screen-code";

// Two small forms in a real Chrome: skipped when Chrome is not installed. No server and no network.
const START = 'import "@/styles/index.css"; import { useState } from "react"; import { createRoot } from "react-dom/client"; const root = createRoot(document.getElementById("app"));';
const EFFECTIVE = START + `
  import { LiveAnswer } from "@/app/(staff)/documents/_live/_components/LiveAnswer";
  const spec = { key: "agreement.effectiveDate", label: "Effective date", type: "date", choices: [], source: "inferred" };
  function One() {
    const [field, setField] = useState({ value: "", source: "agreement", sourceNote: "on signing" });
    window.printed = field.value;
    return <section className="card" style={{ maxWidth: 420 }}><LiveAnswer asks={{}} state={{ fields: { [spec.key]: field } }} spec={spec} question={null} name="n" markOf={() => (field.value ? "filled" : "open")} onChange={(values) => setField({ sourceNote: null, ...values[spec.key] })} /></section>;
  }
  root.render(<One />);`;
const SIGNER = START + `
  import { SignerEditForm } from "@/app/(staff)/documents/esigning/new/_components/SignerEditForm";
  const signer = { id: "r1", name: "ZZ UX TEST Mei", role: "Director", email: "mei@example.com", address: "", contactId: null, officerId: "o1", group: "A" };
  window.saves = [];
  function One() {
    const [loading, setLoading] = useState(true);
    window.arrive = () => setLoading(false);
    const person = loading ? null : { key: "officer-o1", name: signer.name, role: "Director", email: "", address: "", contactId: null, officerId: "o1" };
    const context = { companyId: "c", myEmail: "", person, loading, canSaveContact: true, canUpdateContact: true, canLinkOfficer: true, canReadContacts: true, signerContactIds: [], onSaved() {} };
    return <section className="card" style={{ maxWidth: 560 }}><SignerEditForm signer={signer} others={[signer]} context={context} onSave={(patch) => window.saves.push(patch.email)} onCancel={() => {}} onPending={() => {}} /></section>;
  }
  root.render(<One />);`;
const action = (name: string) => "export const " + name.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase()) + ' = async () => ({ ok: true, outcome: { kind: "saved", contactId: "c9" } });';

describe.skipIf(!existsSync(chromePath()))("small forms in Chrome", () => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  }, 60_000);
  afterAll(() => browser?.close());

  const show = async (code: string, width: number) => {
    const page = await browser.newPage();
    await page.setViewport({ width, height: 700 });
    await (await showScreenCode(page, { code, action, address: "/zz" }))();
    await page.waitForSelector("input");
    const settle = () => page.evaluate(() => new Promise((done) => setTimeout(done, 150)));
    const isWide = () => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    return { page, settle, isWide };
  };

  it.each([1920, 1440, 720])("an effective date is asked for with what the agreement says, and takes the words or a date (GH15), at %i px", async (width) => {
    const { page, settle, isWide } = await show(EFFECTIVE, width);
    const seen = () => page.evaluate(() => ({ text: document.body.innerText, printed: (window as unknown as { printed: string }).printed }));
    expect((await seen()).text).toContain("The agreement says: on signing");
    await page.click(".live-link");
    await settle();
    expect(await seen()).toEqual({ text: expect.stringContaining("Choose a date instead"), printed: "the date of signing" });
    await page.click(".live-link");
    await settle();
    expect((await seen()).printed).toBe("");
    await page.type("input", "5 Jan 2027");
    await page.keyboard.press("Tab");
    await settle();
    expect((await seen()).printed).toBe("5 Jan 2027");
    expect(await isWide()).toBe(false);
    await page.close();
  }, 60_000);

  it.each([1440, 720])("Enter while the officer list loads saves once when the list is here (GH21), at %i px", async (width) => {
    const { page, settle, isWide } = await show(SIGNER, width);
    const saves = () => page.evaluate(() => (window as unknown as { saves: string[] }).saves);
    await page.focus('input[type="email"]');
    await page.keyboard.press("End");
    await page.keyboard.type(".sg");
    for (let press = 0; press < 3; press += 1) await page.keyboard.press("Enter");
    await settle();
    expect(await saves()).toEqual([]);
    expect(await page.evaluate(() => document.body.innerText)).toContain("The officer list is still loading.");
    await page.evaluate(() => (window as unknown as { arrive: () => void }).arrive());
    await settle();
    expect(await saves()).toEqual(["mei@example.com.sg"]);
    expect(await isWide()).toBe(false);
    await page.close();
  }, 60_000);
});
