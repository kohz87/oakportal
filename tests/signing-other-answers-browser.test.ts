import { existsSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { showScreenCode } from "./helpers/show-screen-code";

// One page of the signing screen with what an earlier signer filled in, with the app's styles. Made-up words only.
const CODE = `
  import "@/styles/index.css";
  import { createRoot } from "react-dom/client";
  import { SigningPageSheet } from "@/app/(public)/s/[token]/_components/SigningPageSheet";
  const mark = (key, y, width, height, text) => ({ key, documentId: "d", page: 1, x: 0.1, y, width, height, signerName: "ZZ Ravi", kind: "text", text });
  const marks = [mark("fee", 0.1, 0.4, 0.03, "S$5,000 a month"), mark("tick", 0.2, 0.03, 0.02, "X"), mark("day", 0.3, 0.2, 0.03, "25 Dec 2026"), mark("long", 0.4, 0.3, 0.08, "The whole of the fee, and all that goes with it, paid in two parts")];
  const field = { id: "mine", documentId: "d", documentName: "ZZ.pdf", type: "TEXT", page: 1, x: 0.1, y: 0.6, width: 0.4, height: 0.03, name: "Mine", required: true, value: "" };
  createRoot(document.getElementById("app")).render(<SigningPageSheet src="/zz.pdf" pageNumber={1} size={{ width: 595, height: 842 }} ready={false} fields={[field]} marks={marks} answers={{ fields: {}, signature: "", initials: "" }} currentId={null} invalidIds={[]} onActivate={() => {}} onVisible={() => {}} />);
`;

describe.skipIf(!existsSync(chromePath()))("What earlier signers filled in, in Chrome", () => {
  let browser: Browser;
  let page: Page;
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    page = await browser.newPage();
  }, 60_000);
  afterAll(() => browser?.close());

  it("stands inside its box in every width, is read out with who filled it in, and can't be reached or pressed", async () => {
    const load = await showScreenCode(page, { code: CODE, action: () => "", address: "/" });
    for (const width of [390, 1280]) {
      await page.setViewport({ width, height: 900 });
      await load();
      await page.waitForSelector(".sgn-other-text .sgn-type");
      const boxes = await page.evaluate(() =>
        [...document.querySelectorAll(".sgn-other-text")].map((box) => {
          const at = box.getBoundingClientRect();
          const lines = [...box.querySelectorAll(".sgn-type")].map((line) => line.getBoundingClientRect());
          return { said: box.querySelector(".sr-only")!.textContent, lines: lines.length, inside: lines.every((line) => line.height > 3 && line.left >= at.left - 1 && line.right <= at.right + 1 && line.top >= at.top - 1 && line.bottom <= at.bottom + 1) };
        }),
      );
      expect(boxes.map(({ said, inside }) => [said, inside])).toEqual([
        ["Filled in by ZZ Ravi: S$5,000 a month", true],
        ["Filled in by ZZ Ravi: X", true],
        ["Filled in by ZZ Ravi: 25 Dec 2026", true],
        ["Filled in by ZZ Ravi: The whole of the fee, and all that goes with it, paid in two parts", true],
      ]);
      expect(boxes[3]!.lines).toBeGreaterThan(1);
      expect(await page.evaluate(() => [...document.querySelectorAll("button, input, a, [tabindex]")].length)).toBe(1);
      expect(await page.evaluate(() => getComputedStyle(document.querySelector(".sgn-other-text")!).pointerEvents)).toBe("none");
      if (process.env.ZZ_SHOT) await page.screenshot({ path: process.env.ZZ_SHOT + width + ".png" });
    }
  }, 60_000);
});
