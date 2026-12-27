import { existsSync } from "node:fs";
import { join } from "node:path";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { showScreenCode } from "./helpers/show-screen-code";

const NAME = "ZZ UX TEST Look Resolution with a fairly long name for the opening of a bank account and the change of the signatories - ZZ UX TEST Kopi Lane Holdings Pte. Ltd. - 28 Dec 2026";
const CODE = `
  import "@/styles/index.css";
  import { createRoot } from "react-dom/client";
  import { DocumentEnvelopesCard } from "@/app/(staff)/documents/generated/[id]/_components/DocumentEnvelopesCard";
  const one = (id, title, status) => ({ id, title, status, createdAt: new Date("2026-12-28T04:00:00Z"), completedAt: null, documents: [{ id: "d" + id, name: title, isThis: true }] });
  createRoot(document.getElementById("app")).render(<div className="row"><section className="grow"><div className="card">ZZ</div></section><aside className="side-col"><DocumentEnvelopesCard status="FINALIZED" envelopes={[one("e1", ${JSON.stringify(NAME)}, "DRAFT"), one("e2", "ZZ Letter", "SENT")]} /></aside></div>);
`;

describe.skipIf(!existsSync(chromePath()))("The envelopes of a document in Chrome", () => {
  let browser: Browser;
  let page: Page;
  let load: () => Promise<void>;
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    page = await browser.newPage();
    load = await showScreenCode(page, { code: CODE, action: () => "", address: "/documents/generated/zz" });
  }, 60_000);
  afterAll(() => browser?.close());

  // Regression: the name was cut after three narrow lines beside the pill.
  it.each([[1440, 900], [1920, 1080], [720, 450], [390, 800]])("at %i x %i each name is there whole, and the pill never runs over it", async (width, height) => {
    await page.setViewport({ width, height });
    await load();
    await page.waitForSelector(".gen-envelope");
    if (process.env.ZZ_SHOT) await page.screenshot({ path: join(process.env.ZZ_SHOT, "card-" + width + ".png") as `${string}.png` });
    const found = await page.$$eval(".gen-envelope", (rows) =>
      rows.map((row) => {
        const name = row.querySelector<HTMLElement>(".a > b")!;
        const [box, pill, card] = [name.parentElement!, row.querySelector(".pill")!, row.closest(".card")!].map((one) => one.getBoundingClientRect()) as [DOMRect, DOMRect, DOMRect];
        const lines = Math.round(name.getBoundingClientRect().height / parseFloat(getComputedStyle(name).lineHeight));
        const range = document.createRange();
        range.selectNodeContents(name);
        return { cut: range.getBoundingClientRect().bottom > name.getBoundingClientRect().bottom + 1, over: pill.left < box.right - 0.5 && pill.top < box.bottom - 0.5, outside: pill.right > card.right, lines };
      }),
    );
    for (const one of found) expect(one).toMatchObject({ cut: false, over: false, outside: false });
  });
});
