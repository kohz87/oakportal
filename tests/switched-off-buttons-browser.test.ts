import { existsSync } from "node:fs";
import puppeteer from "puppeteer-core";
import { describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { showScreenCode } from "./helpers/show-screen-code";

const KINDS = ["", "p", "d", "r", "g", "p sm"];
const OFF = ["disabled", 'aria-disabled="true"'];
const html = [...KINDS.flatMap((kind) => ["", ...OFF].map((off) => `<button class="btn ${kind}" ${off}>ZZ</button>`)), ...["", ...OFF].map((off) => `<div class="esg-pin-row"><div class="colsel"><button class="btn" ${off}>ZZ</button></div></div>`)].join(" ");

// Every kind of button of the app under a real mouse. Skipped when Chrome is not installed. No server and no network.
describe.skipIf(!existsSync(chromePath()))("a button under the mouse, in Chrome", () => {
  // Regression: a black main button that was switched off grew darker under the mouse, as if it could be pressed.
  it("changes when it can be pressed, and never when it is switched off", async () => {
    const browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    try {
      const page = await browser.newPage();
      const show = await showScreenCode(page, { code: 'import "@/styles/index.css"; document.getElementById("app").innerHTML = ' + JSON.stringify(html), action: () => "", address: "/zz" });
      await show();
      await page.addStyleTag({ content: "*{transition:none!important}" });
      const looks = () => page.$$eval(".btn", (all) => all.map((one) => { const { backgroundColor, opacity, color, boxShadow, filter, textDecorationLine } = getComputedStyle(one); return [backgroundColor, opacity, color, boxShadow, filter, textDecorationLine].join(" "); }));
      const before = await looks();
      const changed: string[] = [];
      for (const [at, one] of (await page.$$(".btn")).entries()) {
        await one.hover();
        if ((await looks())[at] !== before[at]) changed.push(await one.evaluate((el) => el.outerHTML));
      }
      expect(before).toHaveLength((KINDS.length + 1) * 3);
      expect(changed.filter((one) => one.includes("disabled"))).toEqual([]);
      // The mouse is seen at all.
      expect(changed).toContain('<button class="btn p">ZZ</button>');
      expect(changed).toContain('<button class="btn ">ZZ</button>');
    } finally {
      await browser.close();
    }
  }, 60_000);
});
