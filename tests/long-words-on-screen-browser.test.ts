import { existsSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { showScreenCode } from "./helpers/show-screen-code";

const NAME = "ZZ UX TEST Northbridge International Capital Advisory Services Holdings Private Limited";
const CODE = `
  import "@/styles/index.css";
  import { createRoot } from "react-dom/client";
  import { ToastProvider } from "@/components/ui/Toast";
  import { BillingTable } from "@/app/(staff)/money/billing/_components/BillingTable";
  import { BillingSelectionProvider } from "@/app/(staff)/money/billing/_components/BillingSelectionProvider";
  import { AgreementItemsCard } from "@/app/(staff)/money/agreements/[id]/_components/AgreementItemsCard";
  import { PublishReadinessCard } from "@/app/(staff)/documents/forms/[id]/builder/_components/PublishReadinessCard";
  const row = (id, companyName) => ({ id, companyId: "c", companyName, clientServiceId: "s", serviceName: "ZZ Corporate tax", familyName: "ZZ Tax", feeLineId: "f", feeDescription: "ZZ Monthly fee", timing: "PREPAID", billingPeriodKey: "2026-10", status: "OPEN", expectedDate: "2026-10-19", calculatedDate: "2026-10-19", dateOverridden: false, dateOverrideReason: null, timingState: null, amountCents: 38000, currency: "SGD", quantity: null, isTiered: false, billedDate: null, externalReference: null, waiverReason: null, updatedAt: "2026-12-01T00:00:00.000Z" });
  const message = "The rule of this question points at a question that is missing.";
  const item = (id, variantName, familyName) => ({ id, variantName, familyName, startDate: "2026-12-01", feeLines: [{ id, companyName: "ZZ UX TEST Scope Pte Ltd", description: "ZZ Fee", amountCents: 10000, currency: "SGD" }] });
  const items = [item("1", "ZZ UX TEST Corporate Secretarial Services", "ZZ UX TEST Corporate Services Family"), item("2", ${JSON.stringify(NAME)}, ${JSON.stringify(NAME)})];
  const screens = {
    services: <AgreementItemsCard view={{ items }} />,
    billing: <BillingSelectionProvider><div className="card"><BillingTable rows={[row("1", ${JSON.stringify(NAME)}), row("2", "ZZ Short")]} emptyText="" search={null} more={null} /></div></BillingSelectionProvider>,
    ready: <div style={{ width: 260 }}><PublishReadinessCard status="DRAFT" readiness={{ blockers: [{ message, fieldId: "f1" }], warnings: [{ message, fieldId: "f2" }, { message }] }} /></div>,
  };
  window.show = (name) => createRoot(document.getElementById("app")).render(<ToastProvider>{screens[name]}</ToastProvider>);
`;

describe.skipIf(!existsSync(chromePath()))("Long words on screen, in Chrome", () => {
  let browser: Browser;
  let page: Page;
  let load: () => Promise<void>;
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    page = await browser.newPage();
    load = await showScreenCode(page, { code: CODE, action: (name) => "export const " + name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase()) + " = async () => ({});", address: "/", instead: { "next/navigation": "export const useRouter = () => ({}); export const usePathname = () => '/'; export const useSearchParams = () => new URLSearchParams(); export const unstable_rethrow = () => {};" } });
  }, 60_000);
  afterAll(() => browser?.close());

  const show = async (name: string, width: number, wait: string) => {
    await page.setViewport({ width, height: 900 });
    await load();
    await page.evaluate((one) => (window as unknown as { show(name: string): void }).show(one), name);
    await page.waitForSelector(wait);
  };

  it("a long company name in Billing ends with an ellipsis inside its cell; a short one is whole", async () => {
    for (const width of [1024, 1440, 1920]) {
      await show("billing", width, ".cell-link");
      const names = await page.$$eval("td .cell-link", (buttons) => buttons.map((button) => {
        const cell = button.closest("td")!;
        const inner = cell.getBoundingClientRect().right - parseFloat(getComputedStyle(cell).paddingRight);
        return { inside: button.getBoundingClientRect().right <= inner + 1, cut: button.scrollWidth > button.clientWidth, dots: getComputedStyle(button).textOverflow };
      }));
      expect(names, String(width)).toEqual([{ inside: true, cut: true, dots: "ellipsis" }, { inside: true, cut: false, dots: "ellipsis" }]);
    }
  });

  it("the services of an agreement show their names and families whole, in the room of the card", async () => {
    for (const width of [390, 768, 1024, 1440]) {
      await show("services", width, "table");
      const seen = await page.$$eval("tbody td", (cells) => cells.filter((cell) => ["Service", "Family"].includes((cell as HTMLElement).dataset.l ?? "")).map((cell) => {
        const words = cell.querySelector(".money-line, b, .cell-clip")!;
        return { cut: words.scrollHeight > words.clientHeight + 1 || words.scrollWidth > words.clientWidth + 1, isOneLine: words.getBoundingClientRect().height < 30 };
      }));
      expect(seen.map((one) => one.cut), String(width)).toEqual([false, false, false, false]);
      if (width === 1440) expect(seen.slice(0, 2).map((one) => one.isOneLine)).toEqual([true, true]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), String(width)).toBe(true);
    }
  });

  it("the publishing card keeps its icons whole, its links on one line under the text, and no indent", async () => {
    await show("ready", 1440, ".li");
    const rows = await page.$$eval("ul.list > li", (items) => items.map((item) => {
      const icon = item.querySelector("svg")!.getBoundingClientRect();
      const link = item.querySelector("a");
      const text = document.createRange();
      const words = [...item.querySelector(".a")!.childNodes].find((node) => node.nodeType === 3)!;
      text.selectNodeContents(words);
      return { icon: [icon.width, icon.height], indent: item.getBoundingClientRect().left - item.closest(".card")!.getBoundingClientRect().left, linkLines: link ? link.getClientRects().length : 1, linkHigh: link ? Math.round(link.getBoundingClientRect().height / parseFloat(getComputedStyle(link).fontSize)) : 1, under: !link || link.getBoundingClientRect().top >= text.getBoundingClientRect().bottom - 1, wide: item.querySelector(".a")!.getBoundingClientRect().width > 120 };
    }));
    expect(rows).toHaveLength(3);
    for (const row of rows) {
      expect(row).toMatchObject({ icon: [16, 16], linkLines: 1, under: true, wide: true });
      expect(row.linkHigh).toBeLessThanOrEqual(2);
      expect(row.indent).toBeLessThan(25);
    }
  });
});
