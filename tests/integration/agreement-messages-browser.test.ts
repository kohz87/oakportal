import { existsSync } from "node:fs";
import puppeteer, { type Browser } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { showScreenCode } from "../helpers/show-screen-code";

// The letter and signing cards of a draft agreement in a real Chrome: skipped when Chrome is not installed. No server and no network.
const CODE = `
  import "@/styles/index.css";
  import { createRoot } from "react-dom/client";
  import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
  import { ToastProvider } from "@/components/ui/Toast";
  import { AgreementLetterCard } from "@/app/(staff)/money/agreements/[id]/_components/AgreementLetterCard";
  import { AgreementSigningCard } from "@/app/(staff)/money/agreements/[id]/_components/AgreementSigningCard";
  const view = { id: "zz", status: "DRAFT", documentTitle: "ZZ letter", documentStatus: "DRAFT", documentMadeAt: "2026-12-26T00:00:00Z", generatedDocumentId: "d", letterReady: false, letterHasText: false, agreementDate: "2026-12-01", effectiveDate: null, termMonths: 12, entities: [], items: [], representatives: [], signerOfficerIds: ["contact:c9"] };
  const documents = [{ id: "g1", title: "ZZ UX TEST Engagement letter for corporate secretarial and accounting services - ZZ UX TEST Lantern Holdings Pte. Ltd. - 28 Dec 2026", status: "DRAFT", madeAt: "2026-12-28T00:00:00Z", isLetter: false, signed: null, envelope: null }];
  const root = createRoot(document.getElementById("app"));
  window.show = ({ letters, ...changes }) => root.render(<AppRouterContext.Provider value={{ push() {}, replace() {}, refresh() {} }}><ToastProvider><div className="grid min-340"><AgreementLetterCard view={{ ...view, ...changes }} documents={documents} /><AgreementSigningCard view={{ ...view, ...changes }} envelope={null} documents={letters ?? documents} /></div></ToastProvider></AppRouterContext.Provider>);
  window.show({});
`;
const REFUSED = "ZZ UX TEST Leaver is not in the contacts any more. Choose who takes their place under Edit draft. The engagement letter still has blanks. Open the letter and fill them in, then send it again.";
const ACTION = (name: string) =>
  "export const " + name.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase()) + " = async () => (" +
  (name === "send-for-signing-action" ? JSON.stringify({ ok: false, error: REFUSED, fieldErrors: { agreement: ["Missing letter detail: Director role"] } }) : JSON.stringify({ ok: true, missing: ["Director role"], notes: ["Left blank: Signer phone."], joined: [] })) + ");";

describe.skipIf(!existsSync(chromePath()))("what the cards of a draft agreement say, in Chrome", () => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  }, 60_000);
  afterAll(() => browser?.close());

  // Regressions: the button was pressed to 22 pixels by the message under it, and the message stayed after a save that made it untrue.
  it.each([1360, 390])("stands under a button that keeps its height, inside the card, and goes once the draft says something else, at %i wide", async (width) => {
    const page = await browser.newPage();
    await page.setViewport({ width, height: 1000 });
    await (await showScreenCode(page, { code: CODE, action: ACTION, address: "/money/agreements/zz" }))();
    const show = (changes: object) => page.evaluate((now) => (window as unknown as { show: (now: object) => void }).show(now), changes);
    const text = () => page.evaluate(() => document.body.innerText);
    const heights = () => page.$$eval("button[type=submit]", (all) => all.map((one) => Math.round(one.getBoundingClientRect().height)));
    await page.waitForSelector("button[type=submit]");
    const before = await heights();
    expect(before).toHaveLength(2);
    for (const button of await page.$$("button[type=submit]")) await button.click();
    await page.waitForFunction(() => document.body.innerText.includes("Missing letter detail") && document.body.innerText.includes("Left blank"));
    if (process.env.ZZ_SHOT) await page.screenshot({ path: process.env.ZZ_SHOT + "/messages-" + width + ".png", fullPage: true });
    expect(await heights()).toEqual(before);
    // The name of a document made in Generate documents is whole, inside its card.
    expect(await page.$eval(".agreement-documents a", (link) => link.getBoundingClientRect().right <= link.closest(".card")!.getBoundingClientRect().right - 19 && getComputedStyle(link).textOverflow !== "ellipsis" && link.parentElement!.scrollHeight <= link.parentElement!.clientHeight + 1)).toBe(true);
    // Nothing stands out of its card, whose padding is 20 pixels.
    expect(await page.$$eval(".card", (all) => all.map((card) => card.getBoundingClientRect().bottom - Math.max(...[...card.querySelectorAll("p,button")].map((one) => one.getBoundingClientRect().bottom)) >= 19))).toEqual([true, true]);
    // The press itself changes where the letter stands, and its message stays.
    await show({ letterReady: true, letterHasText: true });
    expect(await text()).toContain("still empty: Director role.");
    expect(await text()).toContain(REFUSED);
    await show({ signerOfficerIds: ["o1"] });
    for (const gone of ["still empty", "Left blank", "any more", "Missing letter detail"]) expect(await text()).not.toContain(gone);
    // Changed back, it does not come back by itself; the next press says it again.
    await show({});
    expect(await text()).not.toContain("Missing letter detail");
    // Several letters: each is named whole, with where it stands, inside the card.
    const title = "ZZ UX TEST Engagement letter for corporate secretarial services - ZZ UX TEST Lantern Holdings Pte. Ltd.";
    await show({ letterReady: true, letterHasText: true, letters: [{ id: "g1", title, status: "FINALIZED", madeAt: "2026-12-28T00:00:00Z", isLetter: true, signed: null, envelope: { id: "e1", where: "Out for signing", lacksSigners: false } }, { id: "g2", title, status: "DRAFT", madeAt: "2026-12-28T00:00:00Z", isLetter: true, signed: null, envelope: null }] });
    expect(await text()).toContain("Made in Generate documents · 28 Dec 2026 · Out for signing");
    expect(await page.$$eval(".agreement-picks .a > *", (all) => all.map((one) => one.scrollHeight <= one.clientHeight + 1 && one.getBoundingClientRect().right <= one.closest(".card")!.getBoundingClientRect().right - 19))).toEqual(Array(6).fill(true));
    if (process.env.ZZ_SHOT) await page.screenshot({ path: process.env.ZZ_SHOT + "/letters-" + width + ".png", fullPage: true });
    await show({});
    await (await page.$$("button[type=submit]"))[1]!.click();
    await page.waitForFunction(() => document.body.innerText.includes("Missing letter detail"));
    await page.close();
  }, 60_000);
});
