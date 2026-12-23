import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { build, type Plugin } from "esbuild";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { chromePath } from "@/lib/pdf/chrome-path";

// React decides by itself which events its onChange passes on, so this is checked in a real Chrome: a date picked in the calendar reaches a
// card that listens with onChange on a parent. Skipped when Chrome is not installed. No server and no network.
const PAGE_CODE = `
  import { createRoot } from "react-dom/client";
  import { ToastProvider } from "@/components/ui/Toast";
  import { DateInput } from "@/components/ui/DateInput";
  import { ClosingSettingsCard } from "@/app/(staff)/documents/forms/[id]/_components/settings/ClosingSettingsCard";
  let root;
  window.show = (what) => {
    root?.unmount();
    window.saves = [];
    window.heard = [];
    root = createRoot(document.getElementById("app"));
    const heard = (event) => { const form = event.currentTarget; window.heard.push([...new FormData(form)].map((pair) => pair.join("="))); };
    root.render(<ToastProvider>{what === "card"
      ? <ClosingSettingsCard formId="ZZ-FORM-1" acceptingResponses closesAt={null} />
      : <form onChange={heard}><DateInput name={what === "named" ? "due" : undefined} aria-label="Date" /></form>}</ToastProvider>);
  };
`;
const actions: Plugin = {
  name: "no-server",
  setup(on) {
    on.onResolve({ filter: /\/actions\/save-form-settings-action$/ }, () => ({ path: "save", namespace: "action" }));
    on.onLoad({ filter: /.*/, namespace: "action" }, () => ({ contents: "export const saveFormSettingsAction = async (input) => (window.saves.push(input.patch), { ok: true });" }));
  },
};
// A day of the month shown that is not today, so that Today is still offered after it.
const OTHER_DAY = singaporeDayKey(new Date()).endsWith("-15") ? "16" : "15";
type Win = { show(what: string): void; saves: Record<string, unknown>[]; heard: string[][] };

describe.skipIf(!existsSync(chromePath()))("a date picked in the calendar, in Chrome", () => {
  let browser: Browser;
  let page: Page;
  beforeAll(async () => {
    const { outputFiles } = await build({
      stdin: { contents: PAGE_CODE, resolveDir: process.cwd(), loader: "tsx" },
      bundle: true, write: false, format: "iife", platform: "browser", jsx: "automatic", plugins: [actions],
      alias: { "@": resolve("src") }, define: { "process.env.NODE_ENV": '"production"', "process.env.__NEXT_ROUTER_BASEPATH": '""' }, logLevel: "error",
    });
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    page = await browser.newPage();
    await page.setContent('<!doctype html><body><main id="app"></main></body>');
    await page.addScriptTag({ content: "window.process={env:{}};" + outputFiles[0]!.text });
  }, 60_000);
  afterAll(() => browser?.close());

  const settle = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done, 40))));
  const show = async (what: string) => {
    await page.evaluate((name) => (window as unknown as Win).show(name), what);
    await settle();
  };
  const press = async (label: string) => {
    await page.evaluate((text) => [...document.querySelectorAll("button")].find((button) => button.textContent!.trim() === text)!.click(), label);
    await settle();
  };
  const live = (label: string) => page.evaluate((text) => [...document.querySelectorAll("button")].some((button) => button.textContent!.trim() === text && !button.disabled), label);
  const pickInCalendar = async () => {
    await page.click('button[aria-label="Choose a date from a calendar"]');
    await settle();
    await page.evaluate((other) => [...document.querySelectorAll<HTMLButtonElement>(".cal-day")].find((day) => day.textContent!.trim() === other)!.click(), OTHER_DAY);
    await settle();
  };
  const read = () => page.evaluate(() => ({ saves: (window as unknown as Win).saves, heard: (window as unknown as Win).heard, text: document.body.innerText }));

  describe("on a form's closing card", () => {
    beforeEach(() => show("card"));
    it("switches Save and Discard on, and Discard empties the box again", async () => {
      expect([await live("Save changes"), await live("Discard")]).toEqual([false, false]);
      await pickInCalendar();
      expect([await live("Save changes"), await live("Discard")]).toEqual([true, true]);
      await press("Discard");
      expect(await page.$eval('input[name="closesAt"]', (input) => (input as HTMLInputElement).value)).toBe("");
      expect(await live("Save changes")).toBe(false);
    });
    it("says that a typed today has passed, and saves only after asking", async () => {
      expect(await live("Today")).toBe(false);
      await page.type('input[aria-label="Date"]', "today");
      await settle();
      expect((await read()).text).toContain("00:00 has passed, so the form closes as soon as you save.");
      await press("Save changes");
      expect((await read()).saves).toEqual([]);
      await press("Save and close the form");
      expect((await read()).saves).toEqual([{ closesAt: expect.stringMatching(/T00:00:00\+08:00$/) }]);
    });
  });

  it.each(["named", "unnamed"])("is heard by React's onChange on the form around a %s box, with the new date in it", async (what) => {
    await show(what);
    await pickInCalendar();
    const { heard } = await read();
    expect(heard).toEqual([what === "named" ? [expect.stringMatching(new RegExp("^due=\\d{4}-\\d{2}-" + OTHER_DAY + "$"))] : []]);
    await press("Today");
    expect((await read()).heard).toHaveLength(2);
  });
});
