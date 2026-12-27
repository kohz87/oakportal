import { existsSync } from "node:fs";
import { join } from "node:path";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { showScreenCode } from "./helpers/show-screen-code";

// The desk of a made document with the documents made with it. The server is a stand-in: window.answers says what it gives, window.sent what it was asked.
const CODE = `
  import "@/styles/index.css";
  import { useContext } from "react";
  import { createRoot } from "react-dom/client";
  import { ToastProvider } from "@/components/ui/Toast";
  import { DraftWorkflowDesk } from "@/app/(staff)/documents/generate/_components/DraftWorkflowDesk";
  import { SaveBarNext } from "@/app/(staff)/documents/generated/[id]/_lib/save-bar-next";
  function Bar() { const next = useContext(SaveBarNext); return <div className="card"><div className="acts end">{next.buttons}</div></div>; }
  window.sent = []; window.went = []; window.answers = [];
  window.show = (props) => createRoot(document.getElementById("app")).render(<ToastProvider><DraftWorkflowDesk batchId="b1" canSend documentId="d1" {...props}><Bar /></DraftWorkflowDesk></ToastProvider>);
`;
const ACTION = (name: string) => "export const " + name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase()) + " = async (input) => { window.sent.push(input); return window.answers.shift() ?? { ok: true, status: 'ready', envelopeId: 'e1', notice: '', changed: [], signersChanged: [], seal: null }; };";
const INSTEAD = { "next/navigation": "const router = { refresh() {}, push(to) { window.went.push(to); }, replace() {} }; export const useRouter = () => router; export const usePathname = () => '/'; export const useSearchParams = () => new URLSearchParams();" };

type Doc = { id: string; title: string; status: string; companyId: string; companyName: string; toDo: number | null; envelopeId: string | null; isHalf: boolean };
const doc = (id: string, title: string, more: Partial<Doc> = {}): Doc => ({ id, title, status: "DRAFT", companyId: "c1", companyName: "ZZ UX TEST Kopi Lane Pte. Ltd.", toDo: 0, envelopeId: null, isHalf: false, ...more });
const ALL = [
  doc("d1", "ZZ UX TEST Directors' resolution to appoint a director - ZZ UX TEST Kopi Lane Pte. Ltd. - 27 Dec 2026"),
  doc("d2", "ZZ UX TEST Consent to act as director - ZZ UX TEST Kopi Lane Pte. Ltd. - 27 Dec 2026", { toDo: 2 }),
  doc("d3", "ZZ UX TEST Engagement letter - ZZ UX TEST Kopi Lane Pte. Ltd. - 27 Dec 2026", { status: "FINALIZED" }),
  doc("x1", "ZZ UX TEST Paper of the other company", { companyId: "c2", companyName: "ZZ UX TEST Harbour Kite Pte. Ltd." }),
];
const OPEN = "Create envelope in e-signing";
const GO = "Finalise and create the envelope";

describe.skipIf(!existsSync(chromePath()))("Create envelope in e-signing, on a made document", () => {
  let browser: Browser;
  let page: Page;
  let load: () => Promise<void>;
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    page = await browser.newPage();
    load = await showScreenCode(page, { code: CODE, action: ACTION, address: "/documents/generate", instead: INSTEAD });
  }, 60_000);
  afterAll(() => browser?.close());
  beforeEach(async () => {
    await page.setViewport({ width: 1440, height: 900 });
    await load();
  });

  const show = async (documents: Doc[], more: object = {}) => {
    await page.evaluate((props) => (window as unknown as { show(props: object): void }).show(props), { documents, ...more });
    await page.waitForSelector("main .acts .btn, .draft-done .btn");
  };
  const press = async (name: string) => {
    await page.locator(`::-p-aria([name="${name}"][role="button"])`).click();
    await page.evaluate(() => new Promise((done) => setTimeout(done, 120)));
  };
  const sent = () => page.evaluate(() => (window as unknown as { sent: { documentIds: string[]; leftOut: string[] }[] }).sent.map(({ documentIds, leftOut }) => ({ documentIds, leftOut })));
  const went = () => page.evaluate(() => (window as unknown as { went: string[] }).went);
  const ticks = () => page.$$eval('[role="dialog"] input[type=checkbox]', (all) => all.map((one) => ({ on: (one as HTMLInputElement).checked, fixed: (one as HTMLInputElement).disabled })));
  const tick = (at: number) => page.$$eval('[role="dialog"] input[type=checkbox]', (all, index) => (all[index] as HTMLInputElement).click(), at);
  const says = () => page.$eval('[role="dialog"]', (el) => (el as HTMLElement).innerText.replace(/\s+/g, " "));

  // Regression: one press finalised every document of the company, and nothing had said so.
  it("asks first which documents go in, and sends only those", async () => {
    await show(ALL);
    await press(OPEN);
    expect(await sent()).toEqual([]);
    expect(await ticks()).toEqual([{ on: true, fixed: true }, { on: true, fixed: false }, { on: true, fixed: false }]);
    const words = await says();
    expect(words).toContain("The ticked documents are finalised and put in one envelope; nothing is sent yet.");
    expect(words).toContain("2 to fill in");
    expect(words).not.toContain("other company");
    await tick(1);
    await press(GO);
    expect(await sent()).toEqual([{ documentIds: ["d1", "d3"], leftOut: ["d2"] }]);
    expect(await went()).toEqual(["/documents/esigning/new?envelope=e1&check=1"]);
  });

  it("Cancel leaves everything as it is, and the next time all are ticked again", async () => {
    await show(ALL);
    await press(OPEN);
    await tick(1);
    await press("Cancel");
    expect([await page.$('[role="dialog"]'), await sent()]).toEqual([null, []]);
    await press(OPEN);
    expect((await ticks()).map(({ on }) => on)).toEqual([true, true, true]);
  });

  it("Try again after a stop comes with the same ticks, and Use it as it is now goes by them", async () => {
    await show(ALL);
    await page.evaluate(() => (window as unknown as { answers: object[] }).answers.push({ ok: false, error: "ZZ stopped", envelopeId: null, stop: null }, { ok: true, status: "changed", envelopeId: "e1", notice: "", changed: [{ id: "d1", title: "ZZ", what: ["the wording"] }], signersChanged: [], seal: { documents: {}, signers: {} } }));
    await press(OPEN);
    await tick(1);
    await press(GO);
    await press("Try again: ZZ UX TEST Kopi Lane Pte. Ltd.");
    expect((await ticks()).map(({ on }) => on)).toEqual([true, false, true]);
    await press(GO);
    await press("Use it as it is now: ZZ UX TEST Kopi Lane Pte. Ltd.");
    expect(await sent()).toEqual(Array(3).fill({ documentIds: ["d1", "d3"], leftOut: ["d2"] }));
  });

  it("one that is in an envelope already stays out of the new one, and opens its own", async () => {
    const documents = ALL.map((one) => (one.id === "d3" ? { ...one, envelopeId: "e9" } : one));
    await show(documents);
    await press(OPEN);
    expect(await ticks()).toEqual([{ on: true, fixed: true }, { on: true, fixed: false }, { on: false, fixed: true }]);
    expect(await says()).toContain("In an envelope already");
    await load();
    await show(documents, { documentId: "d3" });
    expect(await page.$$eval(".draft-done .btn", (all) => all.map((one) => one.textContent))).toEqual(["Open the document", "Open the envelope"]);
  });

  // Counterexample found (review): documents of an envelope that stopped halfway looked free.
  it("marks what is in an envelope that isn't finished, with the way there; the others can go, and from one of its own it is finished", async () => {
    const documents = ALL.map((one) => (one.id === "d2" || one.id === "d3" ? { ...one, envelopeId: "e9", isHalf: true } : one));
    await show(documents);
    await press(OPEN);
    expect(await ticks()).toEqual([{ on: true, fixed: true }, { on: false, fixed: true }, { on: false, fixed: true }]);
    expect(await says()).toContain("In an envelope that isn’t finished");
    expect(await page.$$eval(".envelope-way", (all) => all.map((one) => one.getAttribute("href")))).toEqual(Array(2).fill("/documents/esigning/new?envelope=e9&check=1"));
    for (const width of [1440, 720, 390]) {
      await page.setViewport({ width, height: 800 });
      if (process.env.ZZ_SHOT) await page.screenshot({ path: join(process.env.ZZ_SHOT, "half-" + width + ".png") as `${string}.png` });
      expect(await page.$$eval(".envelope-ticks li", (all) => all.every((row) => row.scrollWidth <= row.clientWidth + 1 && [...row.children].every((one) => one.getBoundingClientRect().right <= row.getBoundingClientRect().right + 1)))).toBe(true);
    }
    await page.setViewport({ width: 1440, height: 900 });
    await press(GO);
    expect(await sent()).toEqual([{ documentIds: ["d1"], leftOut: ["d2", "d3"] }]);
    await load();
    await show(documents, { documentId: "d3" });
    await press(OPEN);
    expect(await ticks()).toEqual([{ on: false, fixed: true }, { on: true, fixed: true }, { on: true, fixed: true }]);
    if (process.env.ZZ_SHOT) await page.screenshot({ path: join(process.env.ZZ_SHOT, "half-goes-on.png") as `${string}.png` });
    await press("Finish the envelope");
    expect(await sent()).toEqual([{ documentIds: ["d2", "d3"], leftOut: ["d1"] }]);
  });

  it("a document alone says the same without ticks; one that is finalised goes straight on", async () => {
    await show([ALL[0]!]);
    await press(OPEN);
    expect(await says()).toContain("The document is finalised and put in an envelope; nothing is sent yet.");
    expect([await ticks(), await sent()]).toEqual([[], []]);
    await load();
    await show([ALL[2]!], { documentId: "d3" });
    await press(OPEN);
    expect(await sent()).toEqual([{ documentIds: ["d3"], leftOut: [] }]);
  });

  it.each([[1440, 900], [1920, 1080], [720, 450], [390, 800]])("at %i x %i nothing is cut and nothing runs over", async (width, height) => {
    await page.setViewport({ width, height });
    await show(ALL);
    await press(OPEN);
    await page.waitForSelector(".envelope-ticks li");
    if (process.env.ZZ_SHOT) await page.screenshot({ path: join(process.env.ZZ_SHOT, "dialog-" + width + ".png") as `${string}.png` });
    const found = await page.evaluate(() => {
      const names = [...document.querySelectorAll<HTMLElement>(".envelope-ticks .check-row")];
      return { names: names.length, sideways: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth), cut: names.filter((one) => one.scrollWidth > one.clientWidth + 1).length, beside: names.every((one) => one.querySelector("span")!.getBoundingClientRect().left > one.querySelector("input")!.getBoundingClientRect().right) };
    });
    expect(found).toEqual({ names: 3, sideways: 0, cut: 0, beside: true });
  });
});
