import { existsSync } from "node:fs";
import fc from "fast-check";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { showScreenCode } from "./helpers/show-screen-code";

const PAGE_CODE = `
  import "@/styles/index.css";
  import { createRoot } from "react-dom/client";
  import { ToastProvider } from "@/components/ui/Toast";
  import { useToast } from "@/components/ui/useToast";
  import { FloatingBar } from "@/components/ui/FloatingBar";
  function Screen({ hint, high, bar }) {
    const { toast } = useToast();
    window.say = toast;
    return <><div style={{ height: high }}>ZZ</div>{bar === "save" ? <div className="tpl-save-row stuck"><span className="tpl-status">{hint}</span><button className="btn primary">Save template</button></div> : bar ? <FloatingBar label="ZZ" start={<button className="btn">Back</button>} hint={hint} end={<><button className="btn">Save & Exit</button><button className="btn primary">Generate</button></>} /> : null}</>;
  }
  let root;
  window.draw = (props) => { root?.unmount(); root = createRoot(document.getElementById("app")); root.render(<ToastProvider><Screen {...props} /></ToastProvider>); };
`;

// What a message says about the page must not hide the buttons of the page.
describe.skipIf(!existsSync(chromePath()))("messages beside the floating bar or the save bar, in Chrome", () => {
  let browser: Browser;
  let page: Page;
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    page = await browser.newPage();
    await (await showScreenCode(page, { code: PAGE_CODE, action: () => "", address: "/" }))();
  }, 60_000);
  afterAll(() => browser?.close());

  it("never cover it, whatever the window, the length of the bar's line, the messages and the scroll", async () => {
    const width = fc.constantFrom(390, 700, 768, 1024, 1440);
    const words = fc.constantFrom("", "ZZ short", "ZZ a longer reason why this cannot go on yet. ".repeat(3));
    await fc.assert(
      fc.asyncProperty(fc.constantFrom("steps", "save"), width, words, fc.constantFrom(100, 3000), fc.constantFrom(0, 1), fc.array(fc.constantFrom("Saved.", "ZZ a message of several lines ".repeat(5)), { minLength: 1, maxLength: 2 }), async (bar, wide, hint, high, scrolled, said) => {
        await page.setViewport({ width: wide, height: 844 });
        const gap = await page.evaluate(async (props, to, messages) => {
          const tools = window as unknown as { draw(props: object): void; say(message: string): void };
          const frame = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
          tools.draw(props);
          await frame();
          for (const one of messages) tools.say(one);
          await frame();
          window.scrollTo(0, to * document.body.scrollHeight);
          await frame();
          const toasts = [...document.querySelectorAll(".toast")].map((one) => one.getBoundingClientRect());
          const bar = document.querySelector(".floatbar,.tpl-save-row.stuck")!.getBoundingClientRect();
          return { shown: toasts.length, covers: toasts.some((one) => one.top < bar.bottom && one.bottom > bar.top), top: Math.min(...toasts.map((one) => one.top)) };
        }, { hint, high, bar }, scrolled, said);
        expect(gap.shown).toBe(said.length);
        expect(gap.covers).toBe(false);
        expect(gap.top).toBeGreaterThanOrEqual(0);
      }),
      { numRuns: 60 },
    );
  }, 90_000);

  it("stand at the foot of a page without one", async () => {
    await page.setViewport({ width: 1440, height: 844 });
    const foot = await page.evaluate(async () => {
      const tools = window as unknown as { draw(props: object): void; say(message: string): void };
      tools.draw({ hint: "", high: 100, bar: false });
      await new Promise((done) => setTimeout(done, 50));
      tools.say("Saved.");
      await new Promise((done) => setTimeout(done, 50));
      return innerHeight - document.querySelector(".toast")!.getBoundingClientRect().bottom;
    });
    expect(foot).toBe(24);
  });
});
