import { existsSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { showScreenCode } from "./helpers/show-screen-code";

// The signers and copies of an envelope with the app's styles, in a box as wide as the page leaves them: ordinary and far too long names and
// emails, every state, with the row's buttons and without.
const CODE = `
  import "@/styles/index.css";
  import { createRoot } from "react-dom/client";
  import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
  import { ToastProvider } from "@/components/ui";
  import { CopyRecipientsCard } from "@/app/(staff)/documents/esigning/[id]/_components/CopyRecipientsCard";
  import { SignersCard } from "@/app/(staff)/documents/esigning/[id]/_components/SignersCard";
  const day = new Date("2026-12-24T02:35:00Z");
  const base = { type: "SIGNER", role: "Director", signingOrder: 1, signingGroup: null, viewedAt: null, signedAt: null, signatureId: null, declinedAt: null, declineReason: null, accessCodeLocked: false, sessionVersion: 0, nextReminderAt: null, linkAvailable: true };
  const recipients = [
    { ...base, id: "r1", name: "ZZ Tan Siti", email: "zz.tan@example.com", status: "NOTIFIED" },
    { ...base, id: "r2", name: "ZZ Muhammad Faizal bin Abdul Rahman Alexander Wong", email: "zz.muhammad.faizal.abdul.rahman@long-company-name.example.com", status: "VIEWED", viewedAt: day },
    { ...base, id: "r3", name: "ZZ Lim Wei", email: "zz.lim@example.com", status: "SIGNED", viewedAt: day, signedAt: day, signatureId: "SIG-4M8T-WQ2C" },
    { ...base, id: "r4", name: "ZZ Ong", email: "zz.ong@example.com", status: "QUEUED", signingOrder: 2, linkAvailable: false },
  ];
  const envelope = { id: "e1", status: "IN_PROGRESS", deliveryMethod: "EMAIL", signingOrder: "SEQUENTIAL", recipients, events: [] };
  let root;
  window.show = (canUpdate, room) => {
    root?.unmount();
    root = createRoot(document.getElementById("app"));
    root.render(<AppRouterContext.Provider value={{ refresh() {}, push() {}, replace() {}, prefetch() {} }}><ToastProvider><div style={{ maxWidth: room }}>
      <SignersCard envelope={envelope} sendsBy="EMAIL" canUpdate={canUpdate} />
      <CopyRecipientsCard rows={[{ id: "c1", name: recipients[1].name, email: recipients[1].email }]} copiesOff={false} />
    </div></ToastProvider></AppRouterContext.Provider>);
  };
`;

describe.skipIf(!existsSync(chromePath()))("The signers of an envelope in Chrome", () => {
  let browser: Browser;
  let page: Page;
  let load: () => Promise<void>;
  const failures: string[] = [];
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    page = await browser.newPage();
    page.on("pageerror", (error) => failures.push(String(error)));
    load = await showScreenCode(page, { code: CODE, action: (name) => "export const " + name.replace(/-([a-z])/g, (_all, letter: string) => letter.toUpperCase()) + " = async () => ({ ok: true });", address: "/" });
  }, 60_000);
  afterAll(() => browser?.close());

  const show = async (width: number, canUpdate: boolean, room = 4000) => {
    await page.setViewport({ width, height: 900 });
    await load();
    await page.evaluate((may, px) => (window as unknown as { show(may: boolean, px: number): void }).show(may, px), canUpdate, room);
    await page.waitForSelector(".esg-signers td", { timeout: 5000 }).catch(() => { throw new Error("Not drawn: " + failures.join("; ")); });
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  };
  const look = () =>
    page.evaluate(() => {
      const card = document.querySelector(".esg-signers")!;
      const rect = (el: Element) => el.getBoundingClientRect();
      const rows = [...card.querySelectorAll("tbody tr")].map((row) => [...row.querySelectorAll("td")]);
      const text = (cell: Element) => {
        const range = document.createRange();
        range.selectNodeContents(cell);
        return range.getBoundingClientRect();
      };
      return {
        sideways: [document.documentElement, ...document.querySelectorAll(".t-scroll")].filter((el) => el.scrollWidth > el.clientWidth + 1).length,
        over: [...document.querySelectorAll(".esg-signers")].flatMap((one) => [...one.querySelectorAll("td, td *")].filter((el) => rect(el).right > rect(one).right + 1)).length,
        // Two cells of a row whose words lie over each other.
        covered: rows.flatMap((cells) => cells.flatMap((a, i) => cells.slice(i + 1).filter((b) => {
          const [one, two] = [text(a), text(b)];
          return Math.min(one.right, two.right) - Math.max(one.left, two.left) > 1 && Math.min(one.bottom, two.bottom) - Math.max(one.top, two.top) > 1;
        }))).length,
        under: rows.every((cells) => {
          const at = (key: string) => rect(cells.find((cell) => cell.dataset.col === key)!);
          return at("email").top >= at("name").bottom - 1 && at("signed").top >= at("viewed").bottom - 1 && Math.abs(at("signed").left - at("viewed").left) < 1;
        }),
      };
    });

  // The page leaves the card the window less the side menu and the margins; 650 px is less than it ever has here.
  it.each([1000, 1100, 1200, 1439])("at %i px the email stands under the name and Signed under Viewed, and nothing is wider than its box", async (width) => {
    for (const canUpdate of [true, false]) {
      for (const room of [650, width - 280]) {
        await show(width, canUpdate, room);
        expect({ canUpdate, room, ...(await look()) }).toEqual({ canUpdate, room, sideways: 0, over: 0, covered: 0, under: true });
      }
    }
  }, 60_000);

  it("at 1440 px every column stands beside the next, and nothing is wider than its box", async () => {
    for (const canUpdate of [true, false]) {
      await show(1440, canUpdate, 1100);
      expect(await look()).toEqual({ sideways: 0, over: 0, covered: 0, under: false });
    }
  }, 60_000);

  it("on a phone the signers are cards that fit", async () => {
    await show(390, true);
    expect(await look()).toMatchObject({ sideways: 0, over: 0, covered: 0 });
  }, 60_000);

  it("a row's menu is not cut off by the table", async () => {
    await show(1000, true, 650);
    await page.click('button[aria-label="More for ZZ Ong"]');
    await page.waitForFunction(() => [...document.querySelectorAll("button")].some((one) => one.textContent === "Fix email"));
    const seen = await page.evaluate(() => {
      const item = [...document.querySelectorAll("button")].find((one) => one.textContent === "Fix email")!;
      const box = item.getBoundingClientRect();
      return document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2) === item;
    });
    expect(seen).toBe(true);
  }, 60_000);
});
