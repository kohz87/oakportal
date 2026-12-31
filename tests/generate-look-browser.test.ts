import { existsSync, mkdirSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { makeLiveExample } from "./helpers/make-live-example";
import { showScreenCode } from "./helpers/show-screen-code";

// Step 3 of Generate documents as the approved mock-up has it, in a real Chrome without a server. Skipped when Chrome is not installed. ZZ_SHOTS=<folder> keeps a picture of each width.
const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const section = (id: string, title: string, attrs: object, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, title, "on"), ...attrs }, content });
const PEOPLE = [["officer:a", "ZZ Tan Mei"], ["officer:b", "ZZ Lim Boon"]] as const;
const LIVE = makeLiveExample(
  { type: "doc", content: [
    section("name", "Company name", { use: "required" }, line("{{company.name}}"), line("DIRECTORS' RESOLUTIONS IN WRITING")),
    section("app", "APPOINTMENT OF SECRETARY", { numbered: true }, line("That {{new.secretary}} be appointed as Secretary of the Company.")),
    section("sign", "Directors", { use: "required", repeat: "directors" }, line("______________________________"), line("{{director.name}}"), line("Director")),
  ] },
  { company: { name: "ZZ UX TEST PTE. LTD." }, "new.secretary": null, "repeat.directors": PEOPLE.map(([key, name]) => ({ key, values: { "director.name": name, "director.role": "Director" } })) },
  { specs: [{ key: "new.secretary", label: "New secretary", type: "text", choices: [], source: "stored" }] },
);
const CODE = `
  import "@/styles/index.css";
  import { useState } from "react";
  import { createRoot } from "react-dom/client";
  import { ToastProvider } from "@/components/ui/Toast";
  import { DocumentFontsProvider } from "@/components/editor/DocumentFontsProvider";
  import { BatchOverview } from "@/app/(staff)/documents/generate/_components/BatchOverview";
  import { LiveDesk } from "@/app/(staff)/documents/_live/_components/LiveDesk";
  import { useLiveDesk } from "@/app/(staff)/documents/_live/_lib/use-live-desk";
  const NAMES = ["ZZ Board Resolution - Appointment of Corporate Secretary", "ZZ Master Services Agreement", "ZZ Auditor Consent to Act", "ZZ Consent to Use of Registered Office Address"];
  const ids = NAMES.map((_, i) => String(i));
  const reader = { answer: async () => ({ ok: false, error: "" }), person: async () => ({ ok: false, error: "" }) };
  function Desk({ live, title, people }) {
    const desk = useLiveDesk({ live, made: live, read: live, userId: null, reader });
    return <LiveDesk title={title} desk={desk} asks={{ reader, source: null, names: {} }} made={live} paper={{ pageSize: "A4", margins: { top: 25, right: 20, bottom: 25, left: 20 } }} lists={{ "repeat.directors": people }} everyone={people} onAdd={async () => null} />;
  }
  function Step({ live, people }) {
    const [at, setAt] = useState({ companyId: "c", templateId: "0" });
    return <div className="fill-step">
      <BatchOverview companyIds={["c"]} templateIds={ids} companyName={() => "ZZ UX TEST Pte. Ltd."} templateName={(id) => NAMES[id]} stateOf={({ templateId }) => templateId === "2" ? { kind: "done", word: "Complete", count: 0 } : { kind: "todo", word: "1 to fill in", count: 1 }} at={at} onGo={setAt} />
      <div className="fill-document"><div className="fill-desk"><div className="fill-panel"><Desk key={at.templateId} live={live} title={NAMES[at.templateId]} people={people} /></div></div></div>
    </div>;
  }
  window.openScreen = (props) => createRoot(document.getElementById("app")).render(<ToastProvider><DocumentFontsProvider fonts={["arial", "times"]}><Step {...props} /></DocumentFontsProvider></ToastProvider>);
`;
const shots = process.env.ZZ_SHOTS;

describe.skipIf(!existsSync(chromePath()))("the look of step 3 of Generate documents, in Chrome", () => {
  let browser: Browser;
  let page: Page;
  const wait = (ms = 250) => new Promise((done) => setTimeout(done, ms));
  const shot = async (name: string) => {
    if (!shots) return;
    mkdirSync(shots, { recursive: true });
    await page.screenshot({ path: shots + "/generate-look-" + name + ".png" });
  };
  const paper = () => page.$eval(".tpl-paper", (one) => (one as HTMLElement).innerText);
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 1000 });
    await (await showScreenCode(page, { code: CODE, action: (name) => "export const " + name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase()) + " = async () => ({ ok: false, error: '' });", address: "/documents/generate" }))();
    const people = PEOPLE.map(([key, name]) => ({ key, name, roles: ["Director"], sources: ["officers"], corporate: false }));
    await page.evaluate((json) => (window as unknown as { openScreen(props: unknown): void }).openScreen(JSON.parse(json)), JSON.stringify({ live: LIVE, people }));
    await page.waitForSelector(".tpl-paper .ProseMirror");
    await wait(800);
  }, 60_000);
  afterAll(() => browser?.close());

  it("a signer is switched off and on under their section, and leaves and comes back on the paper", async () => {
    const line = () => page.$$eval(".secs .secs-pick", (all) => (all.at(-1) as HTMLElement).innerText.replace(/\s+/g, " "));
    const press = async () => {
      await page.click('.secs-below [data-person="officer:b"] input');
      await wait();
    };
    expect([await line(), await paper()]).toEqual(["Directors 2 of 2 sign", expect.stringContaining("ZZ Lim Boon")]);
    await press();
    expect([await line(), await paper()]).toEqual(["Directors 1 of 2 sign", expect.not.stringContaining("ZZ Lim Boon")]);
    await shot("1440-one-signs");
    await press();
    expect([await line(), await paper()]).toEqual(["Directors 2 of 2 sign", expect.stringContaining("ZZ Lim Boon")]);
  });

  it("the overview leads to another document, whose name the card then has", async () => {
    const head = () => page.$eval(".live-head h2", (one) => one.textContent);
    await page.click('.ov-cell[aria-label^="ZZ Auditor"]');
    await wait(600);
    expect(await head()).toBe("ZZ Auditor Consent to Act");
    expect(await page.$$eval(".ov-cell", (all) => all.length)).toBe(4);
    await page.click('.ov-cell[aria-label^="ZZ Board"]');
    await wait(600);
    expect(await head()).toMatch(/^ZZ Board Resolution/);
  });

  it.each([[1920, 1080], [1440, 1000], [1024, 800], [768, 1000], [720, 450], [390, 800]])("at %i x %i the head, the toolbar and the paper are one card, and nothing runs over sideways", async (width, height) => {
    await page.setViewport({ width, height });
    await wait(500);
    const at = await page.evaluate(() => {
      const box = (name: string) => { const { left, right, top, bottom } = document.querySelector(name)!.getBoundingClientRect(); return { left, right, top, bottom }; };
      return { card: box(".live-page"), head: box(".live-head"), bar: box(".tpl-toolbar"), pane: box(".live-pane"), paper: box(".tpl-paper"), top: box(".fill-document").top, wide: document.documentElement.scrollWidth - innerWidth };
    });
    expect(at.wide).toBeLessThanOrEqual(0);
    for (const one of [at.head, at.bar, at.pane]) expect([one.left, one.right]).toEqual([at.card.left, at.card.right]);
    expect(at.bar.top).toBeCloseTo(at.head.bottom, 0);
    expect(at.pane.top).toBeCloseTo(at.bar.bottom, 0);
    expect(at.paper.left).toBeGreaterThanOrEqual(at.pane.left);
    expect(at.paper.right).toBeLessThanOrEqual(at.pane.right + 0.5);
    // A low window (200% zoom) still shows the paper once the step stands at the document.
    if (height === 450) expect(at.pane.top - at.top).toBeLessThan(180);
    await shot(width + "x" + height);
  });
});
