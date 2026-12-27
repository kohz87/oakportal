import { existsSync } from "node:fs";
import { join } from "node:path";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { showScreenCode } from "./helpers/show-screen-code";

// The foot menu with each bar that floats over it, in the app's own shell and styles.
const CODE = `
  import "@/styles/index.css";
  import { createRoot } from "react-dom/client";
  import { Dock } from "@/components/shell/Dock";
  import { SECTIONS } from "@/lib/nav/routes";
  import { BulkBar } from "@/components/ui/BulkBar";
  import { FloatingBar } from "@/components/ui/FloatingBar";
  import { WizardNav } from "@/app/(staff)/documents/esigning/new/_components/WizardNav";
  import { FieldActionBar } from "@/app/(staff)/documents/esigning/new/_components/FieldActionBar";
  const nothing = () => {};
  const nav = { busy: false, onBack: nothing, onSaveExit: nothing, onPrimary: nothing, status: <span className="foot-note" role="status">Draft saved 14:05</span>, discard: <button className="btn">Discard draft</button> };
  const BARS = {
    first: <WizardNav {...nav} back={null} primaryLabel="Next: signers" shortLabel="Next" reason="Add a document or choose a company first." discard={null} />,
    signers: <WizardNav {...nav} back={1} primaryLabel="Next: place fields" shortLabel="Next" reason={null} />,
    fields: <WizardNav {...nav} back={2} primaryLabel="Next: delivery and rules" shortLabel="Next" reason="2 signers have no signature field yet: ZZ UX TEST Look Director One and ZZ UX TEST Look Director Two." />,
    restore: <FloatingBar label="Restore a version" hint="This version is older than what is there now." end={<button className="btn primary">Restore version 3</button>} />,
    bulk: <BulkBar count={2} label="ZZ"><button className="btn">Finalise</button><button className="btn">Delete</button></BulkBar>,
    selected: <div className="fld-actbar" role="region"><b className="fld-actbar-text">Signature of ZZ UX TEST One</b><div className="fld-actbar-acts"><button className="btn">Remove</button></div></div>,
  };
  let root;
  window.show = (bar, active) => {
    window.at = active;
    // Letters as wide as the app's own, which this page can't load.
    document.body.innerHTML = '<style>@font-face{font-family:Wide;src:url(/document-fonts/LiberationSans-Regular.ttf)}:root{--font-geist:Wide}</style><div id="shell"></div>';
    root = createRoot(document.getElementById("shell"));
    root.render(<div className="app"><Dock badges={Object.fromEntries(SECTIONS.map(({ id }, at) => [id, { count: [3, 128, 7, 84, 12, 1][at % 6] }]))} /><main className="main"><div className="card" style={{ height: 1500 }}>ZZ</div>{BARS[bar] ?? null}</main></div>);
  };
`;
const INSTEAD = { "next/navigation": "export const usePathname = () => window.at; export const useRouter = () => ({ refresh() {}, push() {} }); export const useSearchParams = () => new URLSearchParams();" };
const BAR = ".floatbar, .bulk-bar, .fld-actbar";

describe.skipIf(!existsSync(chromePath()))("The foot of the screen in Chrome", () => {
  let browser: Browser;
  let page: Page;
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    page = await browser.newPage();
    await (await showScreenCode(page, { code: CODE, action: () => "", address: "/", instead: INSTEAD }))();
  }, 60_000);
  afterAll(() => browser?.close());

  const show = async (width: number, height: number, bar: string, active = "/documents/generated") => {
    await page.setViewport({ width, height });
    await page.evaluate((name, at) => (window as unknown as { show(name: string, at: string): void }).show(name, at), bar, active);
    await page.waitForSelector(".side .dk");
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  };
  const measure = () =>
    page.evaluate((selector) => {
      const bar = document.querySelector(selector)!.getBoundingClientRect();
      const menu = document.querySelector(".side")!.getBoundingClientRect();
      const foot = menu.top > innerHeight / 2 ? menu.top : innerHeight;
      const buttons = [...document.querySelectorAll(selector.split(", ").map((one) => one + " .btn").join(", "))].map((one) => one.getBoundingClientRect());
      const over = [...document.querySelectorAll<HTMLElement>(".floatbar *")].map((one) => one.getBoundingClientRect()).filter((one) => one.width > 0 && (one.left < bar.left || one.right > bar.right + 0.5)).length;
      return { gap: Math.round(foot - bar.bottom), high: Math.round(bar.height), rows: new Set(buttons.map((one) => Math.round(one.top + one.height / 2))).size, lapped: buttons.some((one, at) => at > 0 && one.top < buttons[at - 1]!.bottom && one.left < buttons[at - 1]!.right - 0.5), over };
    }, BAR);

  // Regression: at 200% zoom the bar of the envelope wizard floated in the middle of the page, two rows high, over the places to sign.
  it.each([[720, 450], [640, 400], [844, 390], [900, 560]])("at %i x %i every bar sits just above the foot menu, in one row", async (width, height) => {
    for (const bar of ["first", "signers", "fields", "restore"]) {
      await show(width, height, bar);
      if (process.env.ZZ_SHOT) await page.screenshot({ path: join(process.env.ZZ_SHOT, "foot-" + bar + "-" + width + ".png") as `${string}.png` });
      const { gap, high, rows, lapped, over } = await measure();
      expect({ bar, gap, near: gap >= 4 && gap <= 20, low: high <= 60, rows, lapped, over }).toEqual({ bar, gap, near: true, low: true, rows: 1, lapped: false, over: 0 });
    }
  });

  // No room is kept for an Ask Score button where it stands in the top bar.
  it.each([[720, 450], [390, 800], [800, 1000]])("at %i x %i no bar is lifted over an empty place", async (width, height) => {
    for (const bar of ["signers", "restore", "bulk", "selected"]) {
      await show(width, height, bar);
      const { gap } = await measure();
      expect({ bar, gap, near: gap >= 4 && gap <= 30 }).toEqual({ bar, gap, near: true });
    }
  });

  // Regression: the count stood on the word "Documents" on every page.
  it.each([[720, 450], [640, 400], [621, 380], [844, 390], [900, 560], [768, 500], [390, 800], [600, 400], [1440, 900]])("at %i x %i no count covers a name or an icon of the menu, and none is cut", async (width, height) => {
    for (const active of ["/documents/generated", "/", "/companies"]) {
      await show(width, height, "none", active);
      if (process.env.ZZ_SHOT && active !== "/companies") await page.screenshot({ path: join(process.env.ZZ_SHOT, "menu-" + (active.split("/")[1] || "home") + "-" + width + ".png") as `${string}.png` });
      const found = await page.evaluate(() => {
        const box = (one: Element) => one.getBoundingClientRect();
        const items = [...document.querySelectorAll(".side .dk")].map((item) => ({ item, name: item.querySelector("span:not(.bd)")!, count: item.querySelector(".bd") }));
        const words = (one: Element) => {
          const range = document.createRange();
          range.selectNodeContents(one);
          return range.getBoundingClientRect();
        };
        const isShown = (one: Element) => box(one).width > 1;
        const meets = (a: DOMRect, b: DOMRect) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
        return {
          covered: items.filter(({ name, count }) => count && isShown(name) && meets(words(name), box(count))).map(({ name }) => name.textContent),
          cut: items.filter(({ item, name }) => isShown(name) && (words(name).left < box(item).left - 0.5 || words(name).right > box(item).right + 0.5)).map(({ name }) => name.textContent),
          outside: items.filter(({ item, count }) => count && (box(count).right > box(item).right + 0.5 || box(count).left < box(item).left - 0.5)).map(({ name }) => name.textContent),
          sideways: Math.max(0, document.documentElement.scrollWidth - innerWidth),
        };
      });
      expect({ active, ...found }).toEqual({ active, covered: [], cut: [], outside: [], sideways: 0 });
    }
  });
});
