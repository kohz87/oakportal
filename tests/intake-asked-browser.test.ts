import { existsSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { showScreenCode } from "./helpers/show-screen-code";

// The intake inbox opened by a link to one item, in Chrome, with fifty items in the list: the two cards themselves, in the row the page puts them in.
const CODE = `
  import "@/styles/index.css";
  import { createRoot } from "react-dom/client";
  import { IntakeDetail } from "@/app/(staff)/documents/intake/_components/IntakeDetail";
  import { IntakeList } from "@/app/(staff)/documents/intake/_components/IntakeList";
  const base = { kind: "FORM", sourceName: "ZZ Form", linkedByAutomation: null, companyName: null, about: null, createdAt: new Date("2026-12-24T02:00:00Z") };
  const items = Array.from({ length: 50 }, (_, at) => ({ ...base, id: "p" + at, title: "ZZ UX TEST item " + at, fieldCount: 0 }));
  const item = { ...base, id: "p9", title: "ZZ UX TEST item 9", resource: "company", status: "REJECTED", companyId: null, contactId: null, contactName: null, needsCompany: false, needsContact: false, note: null, flags: [], fields: [], summary: [], lines: [], canApprove: false };
  createRoot(document.getElementById("app")).render(
    <div className="row intake-asked"><IntakeList items={items} selectedId="p9" source={null} page={1} pageSize={50} total={50} /><IntakeDetail item={item} /></div>);
`;
const INSTEAD = {
  "next/navigation": "const router = { refresh() {}, push() {}, replace() {} }; export const useRouter = () => router; export const usePathname = () => '/'; export const useSearchParams = () => new URLSearchParams();",
  HandToScoreSlot: "export const HandToScoreSlot = () => null;",
  ScoreWorkingSlot: "export const ScoreWorkingSlot = () => null;",
  // Parts of an item that is still open, which this one is not.
  IntakeAgentActions: "export const IntakeAgentActions = () => null;",
  IntakeFieldRow: "export const IntakeFieldRow = () => null;",
  IntakeLinkRecord: "export const IntakeLinkRecord = () => null;",
  IntakeProposalActions: "export const IntakeProposalActions = () => null;",
  "is-agent-write-field": "export const isAgentWriteField = () => false;",
};

describe.skipIf(!existsSync(chromePath()))("the intake inbox at the item a link names", () => {
  let browser: Browser;
  let page: Page;
  let load: () => Promise<void>;
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    page = await browser.newPage();
    load = await showScreenCode(page, { code: CODE, action: () => "", address: "/", instead: INSTEAD });
  }, 60_000);
  afterAll(() => browser?.close());

  // Whether the cards fit beside each other goes by the room they have, not by the width of the window: at 920 px with a menu beside them they do not.
  it.each([390, 700, 920, 1000, 1100, 1300, 1440, 1920])("at %i px the item is in sight at once, and the list is first where both fit beside each other", async (width) => {
    await page.setViewport({ width, height: 900 });
    await load();
    await page.waitForSelector(".intake-detail");
    const { list, item } = await page.evaluate(() => {
      const box = (name: string) => { const { left, top, right } = document.querySelector(name)!.getBoundingClientRect(); return { left, top, right }; };
      return { list: box(".intake-list"), item: box(".intake-detail") };
    });
    if (Math.abs(list.top - item.top) < 2) expect(list.right).toBeLessThanOrEqual(item.left);
    else expect(item.top).toBeLessThan(list.top);
    expect(item.top).toBeLessThan(300);
  }, 30_000);
});
